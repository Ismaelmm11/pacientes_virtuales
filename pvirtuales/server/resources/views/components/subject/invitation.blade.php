{{--
|--------------------------------------------------------------------------
| Un invitado sin cuenta — <x-subject.invitation>
|--------------------------------------------------------------------------
|
| El email, cuándo se envió (o "Caducada": el enlace vale 24 h) y
| "Reenviar", que vuelve a pedir la inscripción o la invitación con ese
| email: el servidor manda una invitación nueva (B-37).
|
| Props: invitation (UserInvitation), resend (URL del POST, o null si no
| se puede reenviar), target ('students' o 'collaborators').
|
--}}
@props(['invitation', 'resend' => null, 'target' => 'students'])

@php
    $sent = \Illuminate\Support\Carbon::parse($invitation->created_at);
    $expired = $sent->lt(now()->subHours(24));
@endphp

<li class="person person--invited">
    <span class="avatar avatar--sm avatar--round person__avatar" aria-hidden="true">@</span>
    <span class="person__text">
        <span class="person__name">{{ $invitation->email }}</span>
        <span class="person__email">
            @if ($expired)
                <span class="badge badge--warning">Caducada</span>
                <span class="sr-only">:</span> enviada {{ $sent->locale('es')->diffForHumans() }}
            @else
                Enviada {{ $sent->locale('es')->diffForHumans() }}
            @endif
        </span>
    </span>
    @if ($resend)
        <form method="POST" action="{{ $resend }}" class="person__remove" data-resend>
            @csrf
            <input type="hidden" name="email" value="{{ $invitation->email }}">
            <input type="hidden" name="form_target" value="{{ $target }}">
            <button class="btn btn--ghost btn--sm" type="submit">
                <x-ui.icon name="send" />
                Reenviar<span class="sr-only"> a {{ $invitation->email }}</span>
            </button>
        </form>
    @endif
</li>
