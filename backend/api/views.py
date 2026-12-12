from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST


@csrf_exempt
@require_GET
def health(request):
    return JsonResponse({"ok": True})


@csrf_exempt
@require_POST
def summarise(request):
    return JsonResponse({
        "summary": "Process scheduling decides which ready process gets the CPU next. The chapter compares FCFS, SJF, priority and round robin scheduling.",
        "keyPoints": [
            {"point": "FCFS is simple but can cause the convoy effect.", "page": 42},
            {"point": "Round robin uses a fixed time quantum; too small a quantum increases context-switch overhead.", "page": 47},
        ],
    })



@csrf_exempt
@require_POST
def quiz(request):
    return JsonResponse({
        "questions": [
            {
                "question": "What is a context switch?",
                "answer": "Saving the state of one process and loading the state of another.",
                "page": 44,
            },
            {
                "question": "Is round robin preemptive or non-preemptive?",
                "answer": "Preemptive.",
                "page": 47,
            },
        ],
    })