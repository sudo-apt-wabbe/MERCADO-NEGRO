# Campo do modelo 3D (arquivo .glb). Ajustado para vir depois das
# migracoes do Mercado Negro, assim o "migrate" segue uma linha so.

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('produtos', '0002_alter_produto_preco'),
        ('produtos', '0004_status_e_pagamento'),
    ]

    operations = [
        migrations.AddField(
            model_name='produto',
            name='modelo_3d',
            field=models.CharField(blank=True, default='', max_length=300),
        ),
    ]
