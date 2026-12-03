
from django.conf import settings
from django.core.validators import FileExtensionValidator
from django.db import models


class Produto(models.Model):
    nome = models.CharField(max_length=100)
    codigo_barras = models.CharField(
        max_length=13,
        unique=True,
        null=True,
        blank=True
    )
    categoria = models.CharField(max_length=50)
    descricao = models.TextField(blank=True)
    preco = models.DecimalField(max_digits=10, decimal_places=2)

    # Preço de oferta. Vazio = o produto não está em oferta.
    preco_promocional = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
    )

    # Foto do produto. Fica salva na pasta media/produtos/.
    # Usamos FileField (e não ImageField) para não precisar instalar o Pillow;
    # o validador só aceita extensões de imagem.
    imagem = models.FileField(
        upload_to="produtos/",
        null=True,
        blank=True,
        validators=[
            FileExtensionValidator(["jpg", "jpeg", "png", "webp", "gif"])
        ],
    )

    # Modelo 3D do produto (.glb). Duas formas de informar:
    #  - modelo_3d: caminho de um modelo que ja vem no projeto,
    #    ex.: "modelos3d/arroz.glb" (pasta produtos/static/produtos/modelos)
    #    ou um link completo https://...glb
    #  - arquivo_3d: arquivo .glb enviado pelo painel (fica em media/produtos/3d/)
    #    Se os dois existirem, vale o arquivo enviado.
    modelo_3d = models.CharField(max_length=300, blank=True, default="")
    arquivo_3d = models.FileField(
        upload_to="produtos/3d/",
        null=True,
        blank=True,
        validators=[FileExtensionValidator(["glb", "gltf"])],
    )

    estoque = models.PositiveIntegerField(default=0)
    ativo = models.BooleanField(default=True)
    data_cadastro = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.nome

    @property
    def em_oferta(self):
        return (
            self.preco_promocional is not None
            and self.preco_promocional < self.preco
        )

    @property
    def preco_final(self):
        # Preço que o cliente realmente paga.
        return self.preco_promocional if self.em_oferta else self.preco


class Pedido(models.Model):
    """Uma compra finalizada por um cliente."""

    # Etapas do pedido (o administrador muda no painel).
    STATUS = [
        ("recebido", "Recebido"),
        ("separando", "Separando"),
        ("saiu", "Saiu pra entrega"),
        ("entregue", "Entregue"),
        ("cancelado", "Cancelado"),
    ]

    # Formas de pagamento aceitas (todas SIMULADAS: nada é cobrado).
    FORMAS_PAGAMENTO = [
        ("cartao", "Cartão de crédito"),
        ("pix", "Pix"),
        ("paypal", "PayPal"),
    ]

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="pedidos",
    )
    data = models.DateTimeField(auto_now_add=True)

    # Valor da entrega (zero quando a compra passa da meta de frete grátis).
    frete = models.DecimalField(max_digits=8, decimal_places=2, default=0)

    # Total pago: produtos + frete.
    total = models.DecimalField(max_digits=12, decimal_places=2)

    status = models.CharField(max_length=12, choices=STATUS, default="recebido")
    atualizado_em = models.DateTimeField(auto_now=True)

    forma_pagamento = models.CharField(
        max_length=10, choices=FORMAS_PAGAMENTO, blank=True, default=""
    )
    # Ex.: "Visa final 4242 · 3x". Nunca guardamos o número do cartão.
    pagamento_detalhe = models.CharField(max_length=60, blank=True, default="")

    class Meta:
        ordering = ["-data"]  # mais recentes primeiro

    def __str__(self):
        return f"Pedido {self.id} de {self.usuario}"


class ItemPedido(models.Model):
    """Um produto dentro de um pedido."""

    pedido = models.ForeignKey(
        Pedido,
        on_delete=models.CASCADE,
        related_name="itens",
    )

    # Se o produto for excluído depois, o histórico continua existindo:
    # por isso guardamos também o nome e o preço da época da compra.
    produto = models.ForeignKey(
        Produto,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    nome = models.CharField(max_length=100)
    preco_unitario = models.DecimalField(max_digits=10, decimal_places=2)
    quantidade = models.PositiveIntegerField()

    def __str__(self):
        return f"{self.quantidade}x {self.nome}"
