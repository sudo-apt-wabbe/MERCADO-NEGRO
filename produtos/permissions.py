from rest_framework.permissions import BasePermission, SAFE_METHODS


class SomenteEquipePodeAlterar(BasePermission):
    """
    Qualquer pessoa (mesmo sem login) pode VER os produtos.
    Só usuários da equipe (is_staff) podem criar, editar e excluir.
    """

    def has_permission(self, request, view):
        # SAFE_METHODS são os métodos de leitura: GET, HEAD e OPTIONS.
        if request.method in SAFE_METHODS:
            return True

        return bool(request.user and request.user.is_staff)
