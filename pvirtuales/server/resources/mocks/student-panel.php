<?php
// MOCK — Panel del alumno: asignaturas con sus pacientes y el estado de cada uno.
// Desde el 25/11 el panel real usa los datos del controlador: este fichero solo
// lo usa la copia de prueba (herramientas/pruebas-navegador/preview-panel.php).
// Sustituir por: los pacientes publicados de las asignaturas del alumno, con su
// identidad (PatientRoleIdentity) y el estado derivado de su intento
// (ver PENDIENTES.md, M-01 y B-01).
//
// Forma de cada paciente:
//   id, case_title                       → tabla patients
//   identity.*                           → tabla patient_role_identity (mismos nombres)
//   status                               → available | quiz_pending | grading | published
//   attempt_id                           → id del intento (test_attempts), null si no hay
//
// Los datos de los casos son inventados.
return [
    [
        'id'   => 1,
        'name' => 'Medicina Interna',
        'code' => 'MI-301',
        'patients' => [
            [
                'id'         => 101,
                'case_title' => 'Dolor torácico de esfuerzo',
                'status'     => 'available',
                'attempt_id' => null,
                'identity'   => [
                    'patient_name'     => 'Juan Ruiz Moreno',
                    'patient_age'      => 54,
                    'patient_gender'   => 'Hombre',
                    'occupation'       => 'Conductor de autobús',
                    'education_level'  => 'Bachillerato',
                    'personal_context' => 'Casado, con dos hijos. Fuma veinte cigarrillos al día desde los dieciocho años y apenas hace ejercicio.',
                ],
            ],
            [
                'id'         => 102,
                'case_title' => 'Cansancio y sed constante',
                'status'     => 'quiz_pending',
                'attempt_id' => 5012,
                'identity'   => [
                    'patient_name'     => 'Marta Toledo Gil',
                    'patient_age'      => 31,
                    'patient_gender'   => 'Mujer',
                    'occupation'       => 'Diseñadora gráfica',
                    'education_level'  => 'Grado universitario',
                    'personal_context' => 'Vive sola en un piso compartido. Trabaja muchas horas frente al ordenador y come a deshoras.',
                ],
            ],
            [
                'id'         => 103,
                'case_title' => 'Fiebre tras un viaje',
                'status'     => 'grading',
                'attempt_id' => 4987,
                'identity'   => [
                    'patient_name'     => 'Andrés Castillo Vera',
                    'patient_age'      => 42,
                    'patient_gender'   => 'Hombre',
                    'occupation'       => 'Ingeniero de obras',
                    'education_level'  => 'Máster',
                    'personal_context' => 'Volvió hace diez días de una obra en Mozambique. No tomó profilaxis antipalúdica.',
                ],
            ],
        ],
    ],
    [
        'id'   => 2,
        'name' => 'Pediatría',
        'code' => 'PED-210',
        'patients' => [
            [
                'id'         => 201,
                'case_title' => 'Tos nocturna que no se va',
                'status'     => 'published',
                'attempt_id' => 4870,
                'identity'   => [
                    'patient_name'     => 'Lucía Prieto Sanz',
                    'patient_age'      => 7,
                    'patient_gender'   => 'Niña',
                    'occupation'       => 'Estudiante de primaria',
                    'education_level'  => 'Primaria',
                    'personal_context' => 'Acude con su madre. En casa hay un gato desde hace tres meses y el padre fuma en la terraza.',
                ],
            ],
            [
                'id'         => 202,
                'case_title' => 'Lactante que no gana peso',
                'status'     => 'available',
                'attempt_id' => null,
                'identity'   => [
                    'patient_name'     => 'Hugo Navarro León',
                    'patient_age'      => 1,
                    'patient_gender'   => 'Niño',
                    'occupation'       => 'Lactante',
                    'education_level'  => 'No aplica',
                    'personal_context' => 'Acude con sus padres, primerizos y muy preocupados. Lactancia mixta desde el segundo mes.',
                ],
            ],
        ],
    ],
    [
        'id'   => 3,
        'name' => 'Salud Mental',
        'code' => 'SM-402',
        'patients' => [
            [
                'id'         => 301,
                'case_title' => 'No puedo dormir',
                'status'     => 'available',
                'attempt_id' => null,
                'identity'   => [
                    'patient_name'     => 'Elena Ortega Ruiz',
                    'patient_age'      => 68,
                    'patient_gender'   => 'Mujer',
                    'occupation'       => 'Profesora jubilada',
                    'education_level'  => 'Licenciatura',
                    'personal_context' => 'Enviudó hace seis meses. Vive sola y su única hija reside en otra ciudad.',
                ],
            ],
        ],
    ],
];
