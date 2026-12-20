<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class PharmoraImageController extends Controller
{
    private const T = 'pharmora_images';

    private function authUser(Request $r)
    {
        return $r->attributes->get('apiUser') ?? abort(401, 'Unauthenticated');
    }

    private function ensureTable(): void
    {
        if (Schema::hasTable(self::T)) return;
        Schema::create(self::T, function ($t) {
            $t->id();
            $t->string('owner_type', 20);
            $t->unsignedBigInteger('owner_id');
            $t->string('path');
            $t->timestamps();
            $t->unique(['owner_type', 'owner_id']);
        });
    }

    private function url(?string $p): ?string { return $p ? '/storage/' . $p : null; }

    private function get(string $type, int $id): ?string
    {
        $this->ensureTable();
        return DB::table(self::T)->where('owner_type', $type)->where('owner_id', $id)->value('path');
    }

    private function put(string $type, int $id, string $path): void
    {
        $this->ensureTable();
        $row = DB::table(self::T)->where('owner_type', $type)->where('owner_id', $id)->first();
        if ($row) {
            DB::table(self::T)->where('id', $row->id)->update(['path' => $path, 'updated_at' => now()]);
            if ($row->path) Storage::disk('public')->delete($row->path);
        } else {
            DB::table(self::T)->insert([
                'owner_type' => $type, 'owner_id' => $id, 'path' => $path,
                'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    private function owns($user, int $pid): bool
    {
        return $user->role !== 'staff'
            && $user->pharmacies()->where('pharmacies.id', $pid)->exists();
    }

    public function show(Request $r)
    {
        $user = $this->authUser($r);
        $pid = (int) $r->query('pharmacy_id');
        return ['data' => [
            'avatar_url' => $this->url($this->get('user', $user->id)),
            'brand_url'  => $pid ? $this->url($this->get('pharmacy', $pid)) : null,
        ]];
    }

    public function avatar(Request $r)
    {
        $user = $this->authUser($r);
        $r->validate(['image' => 'required|file|mimes:jpeg,jpg,png,gif,webp,bmp|max:8192']);
        $p = $this->toWebp($r->file('image')->getRealPath(), 512, 'images/avatars');
        $this->put('user', $user->id, $p);
        return ['data' => ['avatar_url' => $this->url($p)]];
    }

    public function brand(Request $r, $pharmacyId)
    {
        $user = $this->authUser($r);
        $r->validate(['image' => 'required|file|mimes:jpeg,jpg,png,gif,webp,bmp|max:8192']);
        abort_unless($this->owns($user, (int) $pharmacyId), 403, 'Not your pharmacy');
        $p = $this->toWebp($r->file('image')->getRealPath(), 1200, 'images/brands');
        $this->put('pharmacy', (int) $pharmacyId, $p);
        return ['data' => ['brand_url' => $this->url($p)]];
    }

    /** Any supported image -> resized WebP (q=80); returns the stored relative path. */
    private function toWebp(string $file, int $max, string $dir): string
    {
        if (!function_exists('imagewebp'))
            abort(500, 'Server is missing PHP GD WebP support (sudo apt install php-gd)');

        $info = @getimagesize($file) ?: abort(422, 'Invalid image');
        $img = match ($info[2]) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($file),
            IMAGETYPE_PNG  => @imagecreatefrompng($file),
            IMAGETYPE_GIF  => @imagecreatefromgif($file),
            IMAGETYPE_WEBP => @imagecreatefromwebp($file),
            IMAGETYPE_BMP  => @imagecreatefrombmp($file),
            default        => abort(422, 'Unsupported image type'),
        };
        if (!$img) abort(422, 'Could not read this image');

        if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
            $o = @exif_read_data($file)['Orientation'] ?? 1;
            $deg = [3 => 180, 6 => -90, 8 => 90][$o] ?? 0;
            if ($deg && ($rot = imagerotate($img, $deg, 0))) $img = $rot;
        }

        imagepalettetotruecolor($img);
        [$w, $h] = [imagesx($img), imagesy($img)];
        if (max($w, $h) > $max) {
            $scaled = $w >= $h ? imagescale($img, $max) : imagescale($img, intval($w * $max / $h), $max);
            if ($scaled) $img = $scaled;
        }
        imagealphablending($img, false);
        imagesavealpha($img, true);

        ob_start();
        imagewebp($img, null, 80);
        $data = ob_get_clean();
        imagedestroy($img);
        if (!$data) abort(500, 'WebP conversion failed');

        $path = $dir . '/' . Str::uuid() . '.webp';
        Storage::disk('public')->put($path, $data);
        return $path;
    }

    private function forget(string $type, int $id): void
    {
        $this->ensureTable();
        $row = DB::table(self::T)->where('owner_type', $type)->where('owner_id', $id)->first();
        if (!$row) return;
        if ($row->path) Storage::disk('public')->delete($row->path);
        DB::table(self::T)->where('id', $row->id)->delete();
    }

    public function removeAvatar(Request $r)
    {
        $user = $this->authUser($r);
        $this->forget('user', $user->id);
        return ['data' => ['avatar_url' => null]];
    }

    public function removeBrand(Request $r, $pharmacyId)
    {
        $user = $this->authUser($r);
        abort_unless($this->owns($user, (int) $pharmacyId), 403, 'Not your pharmacy');
        $this->forget('pharmacy', (int) $pharmacyId);
        return ['data' => ['brand_url' => null]];
    }
}
