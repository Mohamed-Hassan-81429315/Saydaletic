<?php
declare(strict_types=1);

namespace App\Middleware;

use Cake\Http\Response;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;

class ApiCorsMiddleware implements MiddlewareInterface
{
    private const ALLOWED_ORIGINS = [
        'http://127.0.0.1:4173',
        'http://localhost:4173',
        'http://127.0.0.1:8766',
        'http://localhost:8766',
    ];

    /** Add CORS headers and handle API preflight requests. */
    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        $origin = $request->getHeaderLine('Origin');
        $response = new Response();

        if (in_array($origin, self::ALLOWED_ORIGINS, true)) {
            $response = $response
                ->withHeader('Access-Control-Allow-Origin', $origin)
                ->withHeader('Vary', 'Origin');
        }

        if ($request->getMethod() === 'OPTIONS' && str_starts_with($request->getUri()->getPath(), '/api/')) {
            return $response
                ->withHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
                ->withHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Accept')
                ->withHeader('Access-Control-Max-Age', '600')
                ->withStatus(204);
        }

        $response = $handler->handle($request);
        if (in_array($origin, self::ALLOWED_ORIGINS, true)) {
            $response = $response
                ->withHeader('Access-Control-Allow-Origin', $origin)
                ->withHeader('Vary', 'Origin');
        }

        return $response;
    }
}
