from django.db import models

class SimulationConfig(models.Model):
    cell_speed = models.FloatField(default=1.0)
    food_amount = models.IntegerField(default=50)
    food_energy = models.IntegerField(default=30)
    metabolism_max = models.FloatField(default=0.15)
    max_offspring = models.IntegerField(default=4)
    repro_threshold = models.IntegerField(default=120)
    parent_keep = models.IntegerField(default=50)

    class Meta:
        db_table = 'simulation_config'