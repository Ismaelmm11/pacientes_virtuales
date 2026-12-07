{{--
|--------------------------------------------------------------------------
| <x-ui.alert intent="success">Texto</x-ui.alert>
|--------------------------------------------------------------------------
|
| intent: success | warning | danger | info
| title:  opcional, línea en negrita encima del texto
|
| Los errores se anuncian de inmediato (role="alert"); el resto, de forma
| educada cuando el lector termina lo que esté leyendo (role="status").
|
--}}
@props([
    'intent' => 'info',
    'title'  => null,
])

@php
    $icons = [
        'success' => 'circle-check',
        'warning' => 'triangle-alert',
        'danger'  => 'circle-x',
        'info'    => 'info',
    ];

    $role = $intent === 'danger' ? 'alert' : 'status';
@endphp

<div {{ $attributes->merge(['class' => "alert alert--{$intent}", 'role' => $role]) }}>
    <x-ui.icon :name="$icons[$intent] ?? 'info'" class="alert__icon" />

    <div class="alert__body">
        @if ($title)
            <p class="alert__title">{{ $title }}</p>
        @endif
        {{ $slot }}
    </div>
</div>
