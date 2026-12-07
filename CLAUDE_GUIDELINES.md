# Guía de Desarrollo Laravel - Proyecto

## Stack Tecnológico
- Laravel (última versión)
- PHP 8.2+
- MySQL/PostgreSQL
- Blade Templates
- JavaScript sin frameworks (módulos nativos)
- CSS puro en capas `@layer`, sin Tailwind ni Bootstrap

> **Frontend:** las normas completas están en [`pvirtuales/server/FRONTEND.md`](pvirtuales/server/FRONTEND.md). Accesibilidad obligatoria: **WCAG 2.2 AA**.

## Arquitectura del Proyecto

### Backend (PHP/Laravel)
```
app/
├── Http/
│   ├── Controllers/     # Lógica mínima
│   ├── Requests/        # Validaciones
│   └── Resources/       # Transformación de datos
├── Services/            # Lógica de negocio
├── Repositories/        # Acceso a datos (opcional)
├── Models/              # Eloquent models
└── Traits/              # Funcionalidad reutilizable
```

### Frontend
```
resources/
├── icons/               # Un SVG por icono
└── views/
    ├── components/
    │   ├── layouts/     # base, app, landing
    │   └── ui/          # Componentes Blade (<x-ui.*>)
    └── pages/           # Vistas específicas

public/
├── css/                 # Capas: 01-settings … 06-utilities
├── js/
│   ├── vendor/          # Librerías de terceros (GSAP)
│   ├── modules/         # JS reutilizable
│   └── pages/           # JS de cada pantalla
├── fonts/               # woff2 autoalojadas
└── img/
```

**IMPORTANTE**: Los archivos CSS y JS deben estar en `public/` para compatibilidad
con el servidor de hosting. Referenciar en Blade con `versioned_asset()`, que añade
la versión a la URL para que el navegador no use copias antiguas tras un despliegue:
```php
<link rel="stylesheet" href="{{ versioned_asset('css/05-pages/patients.css') }}">
<script src="{{ versioned_asset('js/pages/patients.js') }}" type="module"></script>
```

## Convenciones de Código

### Nomenclatura
- Controllers: `PascalCase` + sufijo `Controller` (ej: `UserController`)
- Models: `PascalCase`, singular (ej: `User`, `BlogPost`)
- Tablas: `snake_case`, plural (ej: `users`, `blog_posts`)
- Métodos: `camelCase` (ej: `getUserById()`)
- Variables: `camelCase` (ej: `$userName`)
- Constantes: `UPPER_SNAKE_CASE`
- Vistas: `kebab-case` (ej: `user-profile.blade.php`)
- Clases CSS: BEM (ej: `.card`, `.card__title`, `.card--blue`)
- Archivos CSS/JS: `kebab-case` (ej: `user-form.css`, `validation-module.js`)

### Patrones a Aplicar
1. **Service Pattern**: Lógica de negocio compleja
2. **Repository Pattern**: Si hay consultas complejas/reutilizables
3. **Form Request Validation**: Todas las validaciones
4. **Resource Controllers**: CRUD estándar
5. **API Resources**: Transformación de datos

### Ejemplo de Estructura por Feature
```
# Feature: Gestión de Usuarios

app/Http/Controllers/UserController.php
app/Http/Requests/StoreUserRequest.php
app/Services/UserService.php
app/Models/User.php
resources/views/users/index.blade.php
public/css/users.css (si es necesario CSS específico)
public/js/modules/user-handler.js
```

## Organización de Assets (CSS/JS)

### Buenas prácticas para Assets
Detalle completo en `pvirtuales/server/FRONTEND.md`.
- Versionado de assets con `versioned_asset()` (fecha de modificación en la URL)
- Cada hoja CSS en su propio `<link>` (se descargan en paralelo); nunca `@import`
- JS como módulos (`type="module"`) o con `defer`, al final del body
- Sin CDNs: fuentes, iconos y librerías alojados en el proyecto
- Archivos subidos por usuarios en `storage/app/private`, nunca en `public/`

## Principios de Código Limpio
- Single Responsibility Principle
- DRY (Don't Repeat Yourself)
- KISS (Keep It Simple, Stupid)
- Métodos pequeños (<20 líneas)
- Máximo 4 parámetros por método
- Comentarios en español para explicar el "por qué"
- Code in English, Comments in Spanish

## Seguridad
- CSRF protection en todos los forms
- Validación exhaustiva de inputs
- SQL Injection protection (usar Eloquent)
- XSS prevention (usar {{ }} en Blade)
- Authorization con Policies/Gates
- Sanitización de datos de usuario
- Validar y sanitizar archivos subidos
- HTTPS en producción

## Testing (opcional pero recomendado)
- Feature Tests para endpoints
- Unit Tests para Services
- Factories para datos de prueba

## Base de Datos
- Migrations para cualquier cambio de schema
- Seeders para datos iniciales/testing
- Usar Foreign Keys cuando sea apropiado
- Indexes en columnas de búsqueda frecuente
- Soft deletes cuando sea necesario mantener historial

## Consideraciones de Hosting
- Assets en `public/` por requisito del servidor
- Variables de entorno en `.env` (nunca committear)
- Logs configurados apropiadamente
- Cache configurado según ambiente
- Optimizaciones de Laravel (config:cache, route:cache, view:cache)

## Ejemplo de Controller Bien Estructurado
```php
<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserRequest;
use App\Services\UserService;
use Illuminate\Http\Request;

class UserController extends Controller
{
    protected $userService;

    public function __construct(UserService $userService)
    {
        $this->userService = $userService;
    }

    /**
     * Muestra el listado de usuarios
     */
    public function index()
    {
        $users = $this->userService->getAllUsers();
        return view('users.index', compact('users'));
    }

    /**
     * Almacena un nuevo usuario
     */
    public function store(StoreUserRequest $request)
    {
        try {
            $user = $this->userService->createUser($request->validated());
            return redirect()->route('users.index')
                ->with('success', 'Usuario creado exitosamente');
        } catch (\Exception $e) {
            return back()->with('error', 'Error al crear usuario: ' . $e->getMessage());
        }
    }
}
```

## Notas Adicionales
- Siempre proporcionar código completo y funcional
- Incluir todos los imports/namespaces necesarios
- Considerar manejo de errores en cada método
- Pensar en escalabilidad desde el inicio
- Documentar decisiones arquitectónicas importantes
