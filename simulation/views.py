import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.shortcuts import render
from .models import SimulationConfig

def index(request):
    return render(request, 'simulation/index.html')

@csrf_exempt
def config_api(request):
    # Get the first record (create if none)
    cfg, created = SimulationConfig.objects.get_or_create(id=1)

    if request.method == 'GET':
        return JsonResponse({
            'cell_speed': cfg.cell_speed,
            'food_amount': cfg.food_amount,
            'food_energy': cfg.food_energy,
            'metabolism_max': cfg.metabolism_max,
            'max_offspring': cfg.max_offspring,
            'repro_threshold': cfg.repro_threshold,
            'parent_keep': cfg.parent_keep,
        })
    elif request.method == 'POST':
        # Update all fields from POST data
        cfg.cell_speed = float(request.POST.get('cell_speed', cfg.cell_speed))
        cfg.food_amount = int(request.POST.get('food_amount', cfg.food_amount))
        cfg.food_energy = int(request.POST.get('food_energy', cfg.food_energy))
        cfg.metabolism_max = float(request.POST.get('metabolism_max', cfg.metabolism_max))
        cfg.max_offspring = int(request.POST.get('max_offspring', cfg.max_offspring))
        cfg.repro_threshold = int(request.POST.get('repro_threshold', cfg.repro_threshold))
        cfg.parent_keep = int(request.POST.get('parent_keep', cfg.parent_keep))
        cfg.save()
        return JsonResponse({'status': 'ok'})
    return JsonResponse({'error': 'Method not allowed'}, status=405)