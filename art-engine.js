/**
 * art-engine.js — Browser-side generative art (mirrors wallgen.py styles)
 * Renders directly to canvas elements for the gallery
 */

const PALETTES = [
    [[15,5,30],[45,10,80],[120,30,180],[200,80,255],[255,150,230]],
    [[5,15,40],[10,40,90],[20,100,160],[60,180,220],[150,230,255]],
    [[30,5,5],[90,15,10],[200,50,20],[255,120,40],[255,200,80]],
    [[5,20,10],[15,50,25],[30,120,50],[80,200,100],[180,255,150]],
    [[10,10,15],[20,20,40],[60,20,100],[255,50,120],[0,255,200]],
    [[20,10,30],[80,20,60],[180,50,70],[255,130,60],[255,220,100]],
    [[10,15,25],[30,50,80],[80,130,180],[160,210,240],[230,245,255]],
    [[15,5,10],[60,10,15],[150,30,20],[230,80,30],[255,200,50]],
];

const STYLE_NAMES = ['mesh', 'aurora', 'geo', 'waves'];
const PALETTE_NAMES = ['Midnight Purple', 'Ocean Deep', 'Ember', 'Forest', 'Neon Noir', 'Sunset Gold', 'Arctic', 'Magma'];

function lerpColor(c1, c2, t) {
    return [
        Math.round(c1[0] + (c2[0]-c1[0]) * t),
        Math.round(c1[1] + (c2[1]-c1[1]) * t),
        Math.round(c1[2] + (c2[2]-c1[2]) * t),
    ];
}

function paletteSample(pal, t) {
    t = Math.max(0, Math.min(1, t));
    const n = pal.length - 1;
    const idx = t * n;
    const i = Math.min(Math.floor(idx), n-1);
    const f = idx - i;
    return lerpColor(pal[i], pal[Math.min(i+1, n)], f);
}

// Simple noise using interpolated random grid
function generateNoise(w, h, scale, octaves) {
    const result = new Float64Array(w * h);
    for (let oct = 0; oct < octaves; oct++) {
        const freq = scale * (1 << oct);
        const amp = 1 / (1 << oct);
        const gw = Math.max(2, freq + 1);
        const gh = Math.max(2, Math.floor(freq * h / w) + 1);
        const grid = [];
        for (let y = 0; y < gh; y++) {
            grid[y] = [];
            for (let x = 0; x < gw; x++) grid[y][x] = Math.random();
        }
        for (let py = 0; py < h; py++) {
            const gy = (py / h) * (gh - 1);
            const iy = Math.min(Math.floor(gy), gh - 2);
            const fy = gy - iy;
            for (let px = 0; px < w; px++) {
                const gx = (px / w) * (gw - 1);
                const ix = Math.min(Math.floor(gx), gw - 2);
                const fx = gx - ix;
                const v = (grid[iy][ix]*(1-fx)*(1-fy) + grid[iy][ix+1]*fx*(1-fy) +
                           grid[iy+1][ix]*(1-fx)*fy + grid[iy+1][ix+1]*fx*fy);
                result[py*w+px] += v * amp;
            }
        }
    }
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < result.length; i++) {
        if (result[i] < mn) mn = result[i];
        if (result[i] > mx) mx = result[i];
    }
    const range = mx - mn || 1;
    for (let i = 0; i < result.length; i++) result[i] = (result[i] - mn) / range;
    return result;
}

// --- Styles ---
function drawMesh(ctx, w, h, pal) {
    const n1 = generateNoise(w, h, 3, 4);
    const n2 = generateNoise(w, h, 5, 3);
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < w*h; i++) {
        const t = n1[i]*0.7 + n2[i]*0.3;
        const [r,g,b] = paletteSample(pal, t);
        img.data[i*4] = r; img.data[i*4+1] = g; img.data[i*4+2] = b; img.data[i*4+3] = 255;
    }
    ctx.putImageData(img, 0, 0);
}

function drawAurora(ctx, w, h, pal) {
    const img = ctx.createImageData(w, h);
    const noise = generateNoise(w, h, 6, 3);
    // Base color
    for (let i = 0; i < w*h; i++) {
        img.data[i*4] = pal[0][0]; img.data[i*4+1] = pal[0][1]; img.data[i*4+2] = pal[0][2]; img.data[i*4+3] = 255;
    }
    const bands = 3 + Math.floor(Math.random()*3);
    for (let b = 0; b < bands; b++) {
        const cx = w/4 + Math.random()*w/2;
        const spread = w/6 + Math.random()*w/4;
        const ci = 1 + Math.floor(Math.random()*(pal.length-1));
        const color = pal[ci];
        for (let y = 0; y < h; y++) {
            const vy = y/h;
            for (let x = 0; x < w; x++) {
                const dist = Math.abs(x-cx)/spread;
                const falloff = Math.exp(-dist*dist*2);
                let intensity = falloff * (1-vy*0.8) * (0.5+noise[y*w+x]*0.5) * 0.6;
                intensity = Math.min(1, intensity);
                const idx = (y*w+x)*4;
                img.data[idx] = img.data[idx]*(1-intensity) + color[0]*intensity;
                img.data[idx+1] = img.data[idx+1]*(1-intensity) + color[1]*intensity;
                img.data[idx+2] = img.data[idx+2]*(1-intensity) + color[2]*intensity;
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawGeo(ctx, w, h, pal) {
    // Gradient bg
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `rgb(${pal[0].join(',')})`);
    grad.addColorStop(1, `rgb(${pal[1].join(',')})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    
    const shapes = 15 + Math.floor(Math.random()*25);
    for (let i = 0; i < shapes; i++) {
        const ci = Math.floor(Math.random()*pal.length);
        const [r,g,b] = pal[ci];
        const alpha = 0.1 + Math.random()*0.3;
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        const cx = Math.random()*w;
        const cy = Math.random()*h;
        const size = 30 + Math.random()*200;
        const shape = Math.floor(Math.random()*3);
        
        ctx.beginPath();
        if (shape === 0) {
            ctx.arc(cx, cy, size, 0, Math.PI*2);
        } else if (shape === 1) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(Math.random()*Math.PI);
            ctx.fillRect(-size/2, -size/2, size, size*Math.random()*2);
            ctx.restore();
            continue;
        } else {
            ctx.moveTo(cx + Math.random()*size*2-size, cy + Math.random()*size*2-size);
            ctx.lineTo(cx + Math.random()*size*2-size, cy + Math.random()*size*2-size);
            ctx.lineTo(cx + Math.random()*size*2-size, cy + Math.random()*size*2-size);
            ctx.closePath();
        }
        ctx.fill();
    }
}

function drawWaves(ctx, w, h, pal) {
    // Bg
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `rgb(${pal[0].join(',')})`);
    grad.addColorStop(1, `rgb(${pal[1].join(',')})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    
    const waves = 5 + Math.floor(Math.random()*5);
    for (let wi = 0; wi < waves; wi++) {
        const depth = wi / waves;
        const ci = Math.min(pal.length-1, Math.floor((0.3+depth*0.6)*(pal.length-1)));
        const [r,g,b] = pal[ci];
        const amp = 20 + Math.random()*60;
        const freq = 0.003 + Math.random()*0.008;
        const phase = Math.random()*Math.PI*2;
        const yBase = h * (0.3 + depth*0.5);
        const alpha = 0.3 + depth*0.4;
        
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 2) {
            const y = yBase + amp*Math.sin(freq*x+phase) + 10*Math.sin(freq*3*x+phase*2);
            ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
    }
}

const DRAW_FNS = { mesh: drawMesh, aurora: drawAurora, geo: drawGeo, waves: drawWaves };

function generateArt(canvas, style, paletteIdx) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    style = style || STYLE_NAMES[Math.floor(Math.random()*STYLE_NAMES.length)];
    paletteIdx = paletteIdx !== undefined ? paletteIdx : Math.floor(Math.random()*PALETTES.length);
    DRAW_FNS[style](ctx, w, h, PALETTES[paletteIdx]);
    return { style, palette: PALETTE_NAMES[paletteIdx], paletteIdx };
}

// Make available globally
window.ArtEngine = { generateArt, STYLE_NAMES, PALETTE_NAMES, PALETTES };
