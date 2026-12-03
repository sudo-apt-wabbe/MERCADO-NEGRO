from rest_framework import serializers
from .models import ItemPedido, Pedido, Produto


# Tamanho máximo da imagem do produto: 2 MB.
TAMANHO_MAXIMO_IMAGEM = 2 * 1024 * 1024

# Tamanho máximo do modelo 3D (.glb): 25 MB.
TAMANHO_MAXIMO_3D = 25 * 1024 * 1024


def url_modelo_3d(produto, request):
    """Endereço completo do modelo 3D do produto (ou None)."""
    if produto is None:
        return None
    if produto.arquivo_3d:
        url = produto.arquivo_3d.url
    elif produto.modelo_3d:
        url = produto.modelo_3d
        if url.startswith(("http://", "https://")):
            return url
        url = "/" + url.lstrip("/")
    else:
        return None
    return request.build_absolute_uri(url) if request else url


class ProdutoSerializer(serializers.ModelSerializer):
    # Campos calculados (só leitura) para facilitar a vida do React.
    em_oferta = serializers.BooleanField(read_only=True)
    preco_final = serializers.DecimalField(
        max_digits=10, decimal_places=2, read_only=True
    )
    # Link pronto do modelo 3D, para o React só carregar.
    modelo_3d_url = serializers.SerializerMethodField()

    class Meta:
        model = Produto
        fields = "__all__"

    def get_modelo_3d_url(self, produto):
        return url_modelo_3d(produto, self.context.get("request"))

    # Caminho do modelo 3D: vazio, um link https ou um caminho .glb/.gltf
    def validate_modelo_3d(self, valor):
        valor = (valor or "").strip()
        if not valor:
            return ""
        if ".." in valor or not valor.lower().split("?")[0].endswith((".glb", ".gltf")):
            raise serializers.ValidationError(
                "Use um caminho ou link terminado em .glb (ex.: modelos3d/arroz.glb)."
            )
        return valor

    def validate_arquivo_3d(self, arquivo):
        if arquivo and arquivo.size > TAMANHO_MAXIMO_3D:
            raise serializers.ValidationError(
                "O modelo 3D deve ter no máximo 25 MB."
            )
        return arquivo

    # Verifica o nome do produto
    def validate_nome(self, valor):
        valor = valor.strip()

        if not valor:
            raise serializers.ValidationError(
                "O nome do produto é obrigatório."
            )

        return valor

    # Código de barras vazio vira null. O campo é único no banco,
    # e dois produtos com "" dariam erro de duplicado.
    def validate_codigo_barras(self, valor):
        if valor is None:
            return None

        valor = valor.strip()
        return valor or None

    # Verifica o preço do produto
    def validate_preco(self, valor):
        if valor < 0:
            raise serializers.ValidationError(
                "O preço não pode ser negativo."
            )

        return valor

    # Verifica a quantidade em estoque
    def validate_estoque(self, valor):
        if valor < 0:
            raise serializers.ValidationError(
                "O estoque não pode ser negativo."
            )

        return valor

    # Verifica a imagem enviada
    def validate_imagem(self, arquivo):
        if arquivo and arquivo.size > TAMANHO_MAXIMO_IMAGEM:
            raise serializers.ValidationError(
                "A imagem deve ter no máximo 2 MB."
            )

        return arquivo

    # Validação que olha dois campos juntos: preço e preço promocional.
    def validate(self, dados):
        # Na edição parcial (PATCH) o preço pode não vir; usamos o atual.
        preco = dados.get("preco", getattr(self.instance, "preco", None))
        promocional = dados.get(
            "preco_promocional",
            getattr(self.instance, "preco_promocional", None),
        )

        if promocional is not None and preco is not None:
            if promocional <= 0:
                raise serializers.ValidationError({
                    "preco_promocional": [
                        "O preço da oferta deve ser maior que zero."
                    ]
                })

            if promocional >= preco:
                raise serializers.ValidationError({
                    "preco_promocional": [
                        "O preço da oferta deve ser menor que o preço normal."
                    ]
                })

        return dados


class ItemPedidoSerializer(serializers.ModelSerializer):
    imagem = serializers.SerializerMethodField()
    modelo_3d_url = serializers.SerializerMethodField()
    categoria = serializers.CharField(source="produto.categoria", default="", read_only=True)

    class Meta:
        model = ItemPedido
        fields = [
            "id", "produto", "nome", "preco_unitario", "quantidade",
            "imagem", "modelo_3d_url", "categoria",
        ]

    def get_modelo_3d_url(self, item):
        return url_modelo_3d(item.produto, self.context.get("request"))

    def get_imagem(self, item):
        # Mostra a foto atual do produto, se ele ainda existir e tiver foto.
        if not item.produto or not item.produto.imagem:
            return None

        url = item.produto.imagem.url
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url


class PedidoSerializer(serializers.ModelSerializer):
    itens = ItemPedidoSerializer(many=True, read_only=True)
    usuario = serializers.CharField(source="usuario.username", read_only=True)
    status_nome = serializers.CharField(source="get_status_display", read_only=True)
    forma_pagamento_nome = serializers.CharField(
        source="get_forma_pagamento_display", read_only=True
    )

    class Meta:
        model = Pedido
        fields = [
            "id",
            "usuario",
            "data",
            "atualizado_em",
            "status",
            "status_nome",
            "forma_pagamento",
            "forma_pagamento_nome",
            "pagamento_detalhe",
            "frete",
            "total",
            "itens",
        ]
