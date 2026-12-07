<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;


/**
 * Gestiona el proceso de autenticación de usuarios existentes.
 * * Este controlador se encarga de mostrar el formulario de acceso,
 * validar las credenciales mediante Auth::attempt y gestionar 
 * el cierre seguro de sesiones regenerando tokens.
 */
class LoginController extends Controller
{
    /**
     * Intentos fallidos permitidos por email e IP antes de bloquear.
     */
    private const MAX_ATTEMPTS = 5;

    /**
     * Segundos de bloqueo tras agotar los intentos.
     */
    private const LOCKOUT_SECONDS = 60;

    /**
     * Muestra el formulario de login.
     *
     * Es la misma vista que la portada, en estado "login": el formulario
     * aparece bajo el título. Desde la portada se llega sin recargar
     * (ver public/js/pages/home.js); esta ruta cubre la entrada directa,
     * la recarga y la vuelta tras un error.
     *
     * @return \Illuminate\View\View
     */
    public function showLoginForm()
    {
        return view('pages.index', ['mode' => 'login']);
    }

    /**
     * Procesa el intento de autenticación.
     * * @param \Illuminate\Http\Request $request Petición con los campos 'email' y 'password'.
     * @return \Illuminate\Http\RedirectResponse Redirección al dashboard o vuelta al formulario con errores.
     */
    public function login(Request $request)
    {
        // 1. Validar los datos. Con Validator y no $request->validate(): este
        //    redirige a la "página anterior", que puede ser la portada
        //    (ver backToForm)
        $validator = Validator::make($request->only('email', 'password'), [
            'email' => ['required', 'email'],
            'password' => ['required'],
        ], [
            'email.required' => 'Escribe tu email.',
            'email.email' => 'Escribe un email válido, por ejemplo nombre@universidad.es.',
            'password.required' => 'Escribe tu contraseña.',
        ]);

        if ($validator->fails()) {
            return $this->backToForm($validator->errors()->toArray());
        }

        $credentials = $validator->validated();

        // 2. Frenar a quien intenta adivinar contraseñas: tras varios fallos
        //    seguidos con el mismo email desde la misma IP, esperar un minuto
        $throttleKey = Str::lower($request->input('email')) . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, self::MAX_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return $this->backToForm([
                'email' => "Demasiados intentos. Vuelve a intentarlo en {$seconds} segundos.",
            ]);
        }

        // 3. Intentar loguear al usuario
        // (Auth::attempt cifra la contraseña automáticamente y la compara)
        if (Auth::attempt($credentials, $request->filled('remember'))) {
            RateLimiter::clear($throttleKey);

            // 4. Si es correcto: Regenerar la sesión por seguridad (evita Session Fixation)
            $request->session()->regenerate();

            // 5. Redirigir al usuario a donde quería ir (o al inicio)
            return redirect()->intended('/');
        }

        // 6. Si falla: contar el intento y volver al formulario con un error
        RateLimiter::hit($throttleKey, self::LOCKOUT_SECONDS);

        return $this->backToForm([
            'email' => 'El email o la contraseña no son correctos.',
        ]);
    }

    /**
     * Vuelve al formulario de login con errores, conservando el email.
     *
     * Siempre a la ruta "login", nunca back(): desde la portada se abre el
     * formulario sin recargar, así que la "página anterior" que recuerda
     * Laravel sería la portada y el error quedaría oculto.
     *
     * @param  array<string, string|array<int, string>>  $errors
     */
    private function backToForm(array $errors): \Illuminate\Http\RedirectResponse
    {
        return redirect()->route('login')
            ->withErrors($errors)
            ->onlyInput('email');
    }

    /**
     * Cierra la sesión del usuario de forma segura.
     * * @param \Illuminate\Http\Request $request Petición actual para cerrar la sesión.
     * @return \Illuminate\Http\RedirectResponse Redirección al inicio después de cerrar sesión.
     */
    public function logout(Request $request)
    {
        Auth::logout();

        // Invalidar la sesión y regenerar el token CSRF (limpieza de seguridad)
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}