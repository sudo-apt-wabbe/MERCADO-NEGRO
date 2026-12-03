from django.contrib import admin
from .models import ItemPedido, Pedido, Produto


@admin.register(Produto)
class ProdutoAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "nome",
        "categoria",
        "preco",
        "preco_promocional",
        "estoque",
        "ativo",
    )

    search_fields = ("nome", "codigo_barras")
    list_filter = ("categoria", "ativo")


class ItemPedidoInline(admin.TabularInline):
    model = ItemPedido
    extra = 0


@admin.register(Pedido)
class PedidoAdmin(admin.ModelAdmin):
    list_display = ("id", "usuario", "data", "status", "forma_pagamento", "frete", "total")
    list_filter = ("status", "forma_pagamento")
    inlines = [ItemPedidoInline]
