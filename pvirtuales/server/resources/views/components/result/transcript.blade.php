{{--
|--------------------------------------------------------------------------
| La conversación de una consulta — <x-result.transcript>
|--------------------------------------------------------------------------
|
| Los mensajes del alumno y del paciente (sin el de sistema, que lleva el
| prompt). Lo usan el resultado del alumno y la corrección del profesor.
|
| Props:
|   attempt       el intento (interview_transcript)
|   patientName   nombre que firma los mensajes del paciente
|   studentLabel  quién es el alumno para el lector de pantalla ("Tú",
|                 o su nombre en la corrección)
|
| Estilos: 04-components/message.css (.msg-list, .msg).
|
--}}
@props(['attempt', 'patientName', 'studentLabel' => 'Tú'])

@php
    $messages = collect($attempt->interview_transcript ?? [])
        ->filter(fn ($message) => in_array($message['role'] ?? null, ['user', 'assistant'], true))
        ->values();
@endphp

@if ($messages->isEmpty())
    <p class="result__empty">No hay mensajes guardados de esta consulta.</p>
@else
    <ol {{ $attributes->merge(['class' => 'msg-list']) }}>
        @foreach ($messages as $message)
            @if ($message['role'] === 'assistant')
                <li class="msg msg--patient">
                    <span class="msg__author">{{ $patientName }}</span>
                    <p class="msg__text">{{ $message['content'] ?? '' }}</p>
                </li>
            @else
                <li class="msg msg--student">
                    <span class="sr-only">{{ $studentLabel }}:</span>
                    <p class="msg__text">{{ $message['content'] ?? '' }}</p>
                </li>
            @endif
        @endforeach
    </ol>
@endif
