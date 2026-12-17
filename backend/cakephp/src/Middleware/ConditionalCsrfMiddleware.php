<?php
declare(strict_types=1);

namespace App\Middleware;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;

class ConditionalCsrfMiddleware implements MiddlewareInterface
{
    /** Create middleware that skips CSRF protection only for API routes. */
    public function __construct(private MiddlewareInterface $csrfMiddleware)
    {
    }

    /** Apply CSRF protection to non-API requests. */
    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        if (str_starts_with($request->getUri()->getPath(), '/api/')) {
            return $handler->handle($request);
        }

        return $this->csrfMiddleware->process($request, $handler);
    }
}
