// Game variables
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const gameInfo = document.getElementById('game-info');

// Create background elements (clouds)
function createClouds() {
    const clouds = document.querySelectorAll('.cloud');
    clouds.forEach(cloud => cloud.remove());
    
    for (let i = 0; i < 8; i++) {
        const cloud = document.createElement('div');
        cloud.className = 'cloud';
        cloud.style.width = '80px';
        cloud.style.height = '40px';
        cloud.style.top = `${50 + Math.random() * 100}px`;
        cloud.style.left = `${Math.random() * canvas.width}px`;
        document.getElementById('game-container').appendChild(cloud);
    }
}

// Game state
let gameState = {
    stage: 1,
    lives: 3,
    score: 0,
    gameOver: false,
    gameWon: false,
    lastTime: 0,
    animationFrame: 0,
    camera: {
        x: 0,
        y: 0
    },
    wind: 0, // Wind effect
    windChangeTimer: 0 // Timer for wind changes
};

// Player object
const player = {
    x: 50,
    y: 300,
    width: 30,
    height: 40,
    speed: 5,
    velX: 0,
    velY: 0,
    jumping: false,
    grounded: false,
    color: '#FF0000', // Red for Mario
    facing: 'right', // Direction player is facing
    animationState: 0, // For walking animation
    hatColor: '#FF0000', // Red hat
    shirtColor: '#FF0000', // Red shirt
    overallsColor: '#0000FF', // Blue overalls
    skinColor: '#FFCC99', // Skin color
    powerUp: 'normal', // normal, big, fire
    // Physics properties for more realistic movement
    accel: 0.5, // Acceleration rate
    decel: 0.8, // Deceleration rate
    maxSpeed: 7, // Maximum horizontal speed
    jumpPower: 12 // Jump force
};

// Physics
const gravity = 0.5;
const friction = 0.8;
const jumpStrength = -12;
const airResistance = 0.95; // Air resistance when jumping

// Key state tracking
const keys = {};

// Game objects
let platforms = [];
let coins = [];
let enemies = [];
let flags = [];
let particles = []; // For visual effects
let breakableBlocks = []; // Blocks that can be broken
let usedBlocks = []; // Blocks that have been hit but are empty

// Add roundRect function if it doesn't exist
if (CanvasRenderingContext2D.prototype.roundRect === undefined) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, width, height, radius) {
    if (width < 2 * radius) radius = width / 2;
    if (height < 2 * radius) radius = height / 2;
    this.beginPath();
    this.moveTo(x + radius, y);
    this.arcTo(x + width, y, x + width, y + height, radius);
    this.arcTo(x + width, y + height, x, y + height, radius);
    this.arcTo(x, y + height, x, y, radius);
    this.arcTo(x, y, x + width, y, radius);
    this.closePath();
    return this;
  };
}

// Enhanced particle system for effects
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 10 + 2; // Variable size particles
        this.speedX = Math.random() * 10 - 5; // Faster and more varied movement
        this.speedY = Math.random() * 10 - 5; // Faster and more varied movement
        this.color = color;
        this.life = 60; // Longer life for better visibility
        this.gravity = 0.2; // Gravity effect
        this.rotation = Math.random() * Math.PI * 2; // Initial rotation
        this.rotationSpeed = Math.random() * 0.2 - 0.1; // Rotation speed
    }
    
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life--;
        
        // Apply gravity
        this.speedY += this.gravity;
        
        // Apply rotation
        this.rotation += this.rotationSpeed;
        
        // Add air resistance
        this.speedX *= 0.98;
        this.speedY *= 0.98;
    }
    
    draw() {
        ctx.save();
        
        // Apply rotation
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        // Fade out effect
        const alpha = this.life / 60;
        ctx.globalAlpha = alpha;
        
        // Draw particle with glow effect
        ctx.fillStyle = this.color;
        ctx.beginPath();
        
        // Draw different shapes based on size
        if (this.size > 6) {
            // Larger particles are squares with rounded corners
            ctx.roundRect(-this.size/2, -this.size/2, this.size, this.size, 3);
        } else {
            // Smaller particles are circles
            ctx.arc(0, 0, this.size/2, 0, Math.PI * 2);
        }
        
        ctx.fill();
        
        // Add glow effect for sparkle particles
        if (this.color === '#FFFFFF') {
            ctx.shadowColor = '#FFFFFF';
            ctx.shadowBlur = 10;
            ctx.fill();
        }
        
        ctx.restore();
    }
}

// Initialize the game
function init() {
    setupStage(gameState.stage);
    createClouds();
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    requestAnimationFrame(gameLoop);
}

// Handle keydown events
function handleKeyDown(e) {
    keys[e.keyCode] = true;
}

// Handle keyup events
function handleKeyUp(e) {
    keys[e.keyCode] = false;
}

// Setup stage based on stage number
function setupStage(stageNum) {
    // Clear previous objects
    platforms = [];
    coins = [];
    enemies = [];
    flags = [];
    particles = [];
    breakableBlocks = [];
    usedBlocks = [];
    
    // Reset player position
    player.x = 50;
    player.y = 300;
    player.velX = 0;
    player.velY = 0;
    
    // Create platforms based on stage
    switch(stageNum) {
        case 1:
            // Ground with grass texture (extended for longer scene)
            platforms.push({x: 0, y: 370, width: 1200, height: 30, color: '#8BC34A', type: 'ground'});
            
            // Platforms with different textures
            platforms.push({x: 200, y: 300, width: 100, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 400, y: 250, width: 100, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 600, y: 200, width: 100, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 800, y: 250, width: 100, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 1000, y: 300, width: 100, height: 20, color: '#795548', type: 'brick'});
            
            // Pipes
            platforms.push({x: 300, y: 320, width: 40, height: 50, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 500, y: 270, width: 40, height: 50, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 700, y: 320, width: 40, height: 50, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 900, y: 270, width: 40, height: 50, color: '#4CAF50', type: 'pipe'});
            
            // Breakable blocks
            breakableBlocks.push({x: 250, y: 250, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 450, y: 200, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 650, y: 150, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 850, y: 200, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 1050, y: 250, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            
            // Coins
            for (let i = 0; i < 8; i++) {
                coins.push({
                    x: 250 + i*30, 
                    y: 270, 
                    width: 15, 
                    height: 15, 
                    collected: false, 
                    color: '#FFD700',
                    animation: 0
                });
            }
            
            // Additional coins
            for (let i = 0; i < 5; i++) {
                coins.push({
                    x: 700 + i*30, 
                    y: 270, 
                    width: 15, 
                    height: 15, 
                    collected: false, 
                    color: '#FFD700',
                    animation: 0
                });
            }
            
            // Enemies
            enemies.push({
                x: 300, 
                y: 330, 
                width: 30, 
                height: 30, 
                speed: 1, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 500, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 1, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 900, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 1, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            
            // Flag
            flags.push({x: 1100, y: 320, width: 30, height: 50, color: '#FF0000', poleColor: '#C0C0C0'});
            break;
            
        case 2:
            // Ground (extended for longer scene)
            platforms.push({x: 0, y: 370, width: 1200, height: 30, color: '#8BC34A', type: 'ground'});
            
            // Platforms
            platforms.push({x: 150, y: 320, width: 80, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 300, y: 270, width: 80, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 450, y: 220, width: 80, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 600, y: 170, width: 80, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 750, y: 220, width: 80, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 900, y: 270, width: 80, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 1050, y: 320, width: 80, height: 20, color: '#795548', type: 'brick'});
            
            // Pipes
            platforms.push({x: 200, y: 290, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 350, y: 240, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 500, y: 190, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 650, y: 290, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 800, y: 240, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 950, y: 190, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            
            // Breakable blocks
            breakableBlocks.push({x: 180, y: 280, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 330, y: 230, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 480, y: 180, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 630, y: 130, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 780, y: 180, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 930, y: 230, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 1080, y: 280, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            
            // Coins
            for (let i = 0; i < 10; i++) {
                coins.push({
                    x: 180 + i*40, 
                    y: 290, 
                    width: 15, 
                    height: 15, 
                    collected: false, 
                    color: '#FFD700',
                    animation: 0
                });
            }
            
            // Enemies
            enemies.push({
                x: 250, 
                y: 330, 
                width: 30, 
                height: 30, 
                speed: 1.5, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 400, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 1.5, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 550, 
                y: 190, 
                width: 30, 
                height: 30, 
                speed: 1.5, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 850, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 1.5, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 1000, 
                y: 290, 
                width: 30, 
                height: 30, 
                speed: 1.5, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            
            // Flag
            flags.push({x: 1100, y: 320, width: 30, height: 50, color: '#FF0000', poleColor: '#C0C0C0'});
            break;
            
        case 3:
            // Ground (extended for longer scene)
            platforms.push({x: 0, y: 370, width: 1200, height: 30, color: '#8BC34A', type: 'ground'});
            
            // Platforms
            platforms.push({x: 100, y: 320, width: 70, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 250, y: 270, width: 70, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 400, y: 220, width: 70, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 550, y: 170, width: 70, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 200, y: 120, width: 70, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 700, y: 220, width: 70, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 850, y: 270, width: 70, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 1000, y: 320, width: 70, height: 20, color: '#795548', type: 'brick'});
            
            // Pipes
            platforms.push({x: 150, y: 290, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 300, y: 240, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 450, y: 190, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 180, y: 90, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 750, y: 290, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 900, y: 240, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 1050, y: 190, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            
            // Breakable blocks
            breakableBlocks.push({x: 130, y: 280, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 280, y: 230, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 430, y: 180, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 160, y: 80, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 580, y: 130, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 730, y: 180, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 880, y: 230, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 1030, y: 280, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            
            // Coins
            for (let i = 0; i < 12; i++) {
                coins.push({
                    x: 130 + i*35, 
                    y: 290, 
                    width: 15, 
                    height: 15, 
                    collected: false, 
                    color: '#FFD700',
                    animation: 0
                });
            }
            
            // Enemies
            enemies.push({
                x: 180, 
                y: 330, 
                width: 30, 
                height: 30, 
                speed: 2, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 330, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 2, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 480, 
                y: 190, 
                width: 30, 
                height: 30, 
                speed: 2, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 230, 
                y: 90, 
                width: 30, 
                height: 30, 
                speed: 2, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 900, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 2, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 1050, 
                y: 290, 
                width: 30, 
                height: 30, 
                speed: 2, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            
            // Flag
            flags.push({x: 1100, y: 320, width: 30, height: 50, color: '#FF0000', poleColor: '#C0C0C0'});
            break;
            
        case 4:
            // Ground (extended for longer scene)
            platforms.push({x: 0, y: 370, width: 1200, height: 30, color: '#8BC34A', type: 'ground'});
            
            // Platforms
            platforms.push({x: 80, y: 320, width: 60, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 220, y: 270, width: 60, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 360, y: 220, width: 60, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 500, y: 170, width: 60, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 180, y: 120, width: 60, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 320, y: 70, width: 60, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 640, y: 220, width: 60, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 780, y: 270, width: 60, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 920, y: 320, width: 60, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 1060, y: 270, width: 60, height: 20, color: '#795548', type: 'brick'});
            
            // Pipes
            platforms.push({x: 120, y: 290, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 260, y: 240, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 400, y: 190, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 150, y: 90, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 290, y: 40, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 680, y: 290, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 820, y: 240, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 960, y: 190, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 1100, y: 240, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            
            // Breakable blocks
            breakableBlocks.push({x: 110, y: 280, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 250, y: 230, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 390, y: 180, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 140, y: 80, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 280, y: 30, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 530, y: 130, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 670, y: 180, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 810, y: 230, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 950, y: 280, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 1090, y: 230, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            
            // Coins
            for (let i = 0; i < 15; i++) {
                coins.push({
                    x: 110 + i*30, 
                    y: 290, 
                    width: 15, 
                    height: 15, 
                    collected: false, 
                    color: '#FFD700',
                    animation: 0
                });
            }
            
            // Enemies
            enemies.push({
                x: 150, 
                y: 330, 
                width: 30, 
                height: 30, 
                speed: 2.5, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 290, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 2.5, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 430, 
                y: 190, 
                width: 30, 
                height: 30, 
                speed: 2.5, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 130, 
                y: 90, 
                width: 30, 
                height: 30, 
                speed: 2.5, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 270, 
                y: 40, 
                width: 30, 
                height: 30, 
                speed: 2.5, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 850, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 2.5, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 990, 
                y: 290, 
                width: 30, 
                height: 30, 
                speed: 2.5, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            
            // Flag
            flags.push({x: 1100, y: 320, width: 30, height: 50, color: '#FF0000', poleColor: '#C0C0C0'});
            break;
            
        case 5:
            // Ground (extended for longer scene)
            platforms.push({x: 0, y: 370, width: 1200, height: 30, color: '#8BC34A', type: 'ground'});
            
            // Platforms
            platforms.push({x: 60, y: 320, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 180, y: 270, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 300, y: 220, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 420, y: 170, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 150, y: 120, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 270, y: 70, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 390, y: 20, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 540, y: 120, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 660, y: 170, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 780, y: 220, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 900, y: 270, width: 50, height: 20, color: '#795548', type: 'brick'});
            platforms.push({x: 1020, y: 320, width: 50, height: 20, color: '#795548', type: 'brick'});
            
            // Pipes
            platforms.push({x: 100, y: 290, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 220, y: 240, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 340, y: 190, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 130, y: 90, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 250, y: 40, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 370, y: -10, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 580, y: 90, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 700, y: 140, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 820, y: 190, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 940, y: 240, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            platforms.push({x: 1060, y: 290, width: 40, height: 80, color: '#4CAF50', type: 'pipe'});
            
            // Breakable blocks
            breakableBlocks.push({x: 90, y: 280, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 210, y: 230, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 330, y: 180, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 120, y: 80, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 240, y: 30, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 360, y: -20, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 450, y: 130, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 570, y: 80, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 690, y: 130, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 810, y: 180, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 930, y: 230, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            breakableBlocks.push({x: 1050, y: 280, width: 30, height: 30, color: '#FF9800', broken: false, hasItem: true});
            
            // Coins
            for (let i = 0; i < 18; i++) {
                coins.push({
                    x: 90 + i*25, 
                    y: 290, 
                    width: 15, 
                    height: 15, 
                    collected: false, 
                    color: '#FFD700',
                    animation: 0
                });
            }
            
            // Enemies
            enemies.push({
                x: 120, 
                y: 330, 
                width: 30, 
                height: 30, 
                speed: 3, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 240, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 3, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 360, 
                y: 190, 
                width: 30, 
                height: 30, 
                speed: 3, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 100, 
                y: 90, 
                width: 30, 
                height: 30, 
                speed: 3, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 220, 
                y: 40, 
                width: 30, 
                height: 30, 
                speed: 3, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 340, 
                y: -10, 
                width: 30, 
                height: 30, 
                speed: 3, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 700, 
                y: 140, 
                width: 30, 
                height: 30, 
                speed: 3, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 940, 
                y: 240, 
                width: 30, 
                height: 30, 
                speed: 3, 
                direction: -1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            enemies.push({
                x: 1060, 
                y: 290, 
                width: 30, 
                height: 30, 
                speed: 3, 
                direction: 1, 
                color: '#8B4513',
                type: 'goomba',
                animation: 0
            });
            
            // Flag
            flags.push({x: 1100, y: 320, width: 30, height: 50, color: '#FF0000', poleColor: '#C0C0C0'});
            break;
    }
}

// Function to hit block from below
function hitBlockFromBelow() {
    // Check if player is moving upward
    if (player.velY < 0) {
        // Check all breakable blocks
        for (let i = 0; i < breakableBlocks.length; i++) {
            const block = breakableBlocks[i];
            
            // Check if block is not already broken
            if (!block.broken) {
                // Define the player's head position
                const playerHeadY = player.y;
                const blockBottomY = block.y + block.height;
                
                // Check horizontal overlap (more generous)
                const horizontalOverlap = (
                    player.x + player.width > block.x && 
                    player.x < block.x + block.width
                );
                
                // Check if player's head is hitting the bottom of the block
                // We're checking if player's head is above or at the block's bottom
                // and close enough to hit it
                const isHittingBlock = (
                    horizontalOverlap &&
                    playerHeadY <= blockBottomY && 
                    playerHeadY >= blockBottomY - 15 // 15 pixels tolerance
                );
                
                // If both conditions are met, break the block
                if (isHittingBlock) {
                    console.log("Hitting block from below!");
                    // Remove the block from the array and add to used blocks
                    const hitBlock = breakableBlocks.splice(i, 1)[0]; // Remove block from array
                    gameState.score += 50;
                    updateGameInfo();
                    
                    // Create cool explosion effect
                    for (let j = 0; j < 25; j++) {
                        particles.push(new Particle(
                            hitBlock.x + hitBlock.width/2, 
                            hitBlock.y + hitBlock.height/2, 
                            hitBlock.color
                        ));
                    }
                    
                    // Add extra sparkle effect
                    for (let j = 0; j < 10; j++) {
                        particles.push(new Particle(
                            hitBlock.x + hitBlock.width/2, 
                            hitBlock.y + hitBlock.height/2, 
                            '#FFFFFF'
                        ));
                    }
                    
                    // If block had an item, spawn a coin
                    if (hitBlock.hasItem) {
                        coins.push({
                            x: hitBlock.x + 5,
                            y: hitBlock.y - 20,
                            width: 15,
                            height: 15,
                            collected: false,
                            color: '#FFD700',
                            animation: 0
                        });
                    }
                    
                    // Create used block
                    usedBlocks.push({
                        x: hitBlock.x,
                        y: hitBlock.y,
                        width: 30,
                        height: 30,
                        color: '#757575'
                    });
                    
                    // Give player a small upward bounce
                    player.velY = 3;
                    
                    // Decrement i since we removed an element from the array
                    i--;
                    
                    // Break out of loop since we only want to hit one block at a time
                    break;
                }
            }
        }
    }
}

// Update game state
function update(timestamp) {
    // Calculate time delta for smooth animation
    if (!gameState.lastTime) gameState.lastTime = timestamp;
    const deltaTime = timestamp - gameState.lastTime;
    gameState.lastTime = timestamp;
    
    // Update wind effect
    gameState.windChangeTimer -= deltaTime;
    if (gameState.windChangeTimer <= 0) {
        // Change wind direction and strength occasionally
        gameState.wind = (Math.random() * 0.4 - 0.2);
        gameState.windChangeTimer = 3000 + Math.random() * 5000; // 3-8 seconds
    }
    
    // Apply wind to player when in the air
    if (!player.grounded) {
        player.velX += gameState.wind * 0.1;
    }
    
    // Apply physics
    player.velY += gravity;
    
    // Handle keyboard input with acceleration for more realistic movement
    if (keys[37] || keys[65]) { // Left arrow or A
        // Apply acceleration when moving left
        player.velX -= player.accel;
        // Limit maximum speed
        if (player.velX < -player.maxSpeed) {
            player.velX = -player.maxSpeed;
        }
        player.facing = 'left';
    } else if (player.velX < 0 && player.grounded) {
        // Apply deceleration when not pressing left and moving left on ground
        player.velX += player.decel;
        if (player.velX > 0) player.velX = 0;
    }
    
    if (keys[39] || keys[68]) { // Right arrow or D
        // Apply acceleration when moving right
        player.velX += player.accel;
        // Limit maximum speed
        if (player.velX > player.maxSpeed) {
            player.velX = player.maxSpeed;
        }
        player.facing = 'right';
    } else if (player.velX > 0 && player.grounded) {
        // Apply deceleration when not pressing right and moving right on ground
        player.velX -= player.decel;
        if (player.velX < 0) player.velX = 0;
    }
    
    // Apply air resistance when in the air
    if (!player.grounded) {
        player.velX *= airResistance;
    }
    
    if ((keys[38] || keys[87] || keys[32]) && !player.jumping && player.grounded) { // Up arrow, W, or space
        player.jumping = true;
        player.grounded = false;
        player.velY = jumpStrength;
        
        // Add jump particles
        for (let i = 0; i < 5; i++) {
            particles.push(new Particle(
                player.x + player.width/2 + (Math.random() * 20 - 10),
                player.y + player.height,
                '#CCCCCC'
            ));
        }
    }
    
    // Update player animation state
    if (Math.abs(player.velX) > 0.5) {
        player.animationState = (player.animationState + 0.2) % 4;
        
        // Add running particles when moving on ground
        if (player.grounded && Math.random() < 0.3) {
            particles.push(new Particle(
                player.x + player.width/2 + (player.facing === 'right' ? -10 : 10),
                player.y + player.height,
                '#CCCCCC'
            ));
        }
    } else {
        player.animationState = 0;
    }
    
    // Update player position
    player.x += player.velX;
    player.y += player.velY;
    
    // Keep player in bounds
    if (player.x < 0) {
        player.x = 0;
    } else if (player.x + player.width > canvas.width) {
        player.x = canvas.width - player.width;
    }
    
    // Reset grounded state
    player.grounded = false;
    
    // Platform collision
    for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        
        // Check if player is colliding with platform
        if (player.x < p.x + p.width &&
            player.x + player.width > p.x &&
            player.y < p.y + p.height &&
            player.y + player.height > p.y) {
            
            // Collision from top
            if (player.velY > 0 && player.y + player.height < p.y + p.height) {
                player.y = p.y - player.height;
                player.velY = 0;
                player.jumping = false;
                player.grounded = true;
            }
            // Collision from bottom
            else if (player.velY < 0) {
                player.y = p.y + p.height;
                player.velY = 0;
            }
            // Collision from left
            else if (player.velX > 0) {
                player.x = p.x - player.width;
                // Preserve some momentum when hitting walls
                player.velX = player.velX * 0.5;
            }
            // Collision from right
            else if (player.velX < 0) {
                player.x = p.x + p.width;
                // Preserve some momentum when hitting walls
                player.velX = player.velX * 0.5;
            }
        }
    }
    
    // Breakable block collision
    for (let i = 0; i < breakableBlocks.length; i++) {
        const block = breakableBlocks[i];
        if (player.x < block.x + block.width &&
            player.x + player.width > block.x &&
            player.y < block.y + block.height &&
            player.y + player.height > block.y) {
            
            // Collision from top
            if (player.velY > 0 && player.y + player.height < block.y + block.height/2) {
                player.y = block.y - player.height;
                player.velY = 0;
                player.jumping = false;
                player.grounded = true;
            }
            // Collision from bottom (only when jumping up)
            else if (player.velY < 0 && player.y > block.y + block.height/2) {
                player.y = block.y + block.height;
                player.velY = 0;
                // Hit block from below
                hitBlockFromBelow();
            }
            // Collision from left
            else if (player.velX > 0) {
                player.x = block.x - player.width;
                // Preserve some momentum when hitting walls
                player.velX = player.velX * 0.5;
            }
            // Collision from right
            else if (player.velX < 0) {
                player.x = block.x + block.width;
                // Preserve some momentum when hitting walls
                player.velX = player.velX * 0.5;
            }
        }
    }
    
    // Additional check for hitting blocks from below (more responsive)
    if (player.velY < 0) {
        hitBlockFromBelow();
    }
    
    // Used block collision
    for (let i = 0; i < usedBlocks.length; i++) {
        const block = usedBlocks[i];
        if (player.x < block.x + block.width &&
            player.x + player.width > block.x &&
            player.y < block.y + block.height &&
            player.y + player.height > block.y) {
            
            // Collision from top
            if (player.velY > 0 && player.y + player.height < block.y + block.height) {
                player.y = block.y - player.height;
                player.velY = 0;
                player.jumping = false;
                player.grounded = true;
            }
            // Collision from bottom
            else if (player.velY < 0) {
                player.y = block.y + block.height;
                player.velY = 0;
            }
            // Collision from left
            else if (player.velX > 0) {
                player.x = block.x - player.width;
                // Preserve some momentum when hitting walls
                player.velX = player.velX * 0.5;
            }
            // Collision from right
            else if (player.velX < 0) {
                player.x = block.x + block.width;
                // Preserve some momentum when hitting walls
                player.velX = player.velX * 0.5;
            }
        }
    }
    
    // Ground collision with momentum preservation
    if (player.y + player.height > canvas.height - 30) {
        player.y = canvas.height - 30 - player.height;
        // Preserve some momentum when landing
        player.velY = player.velY * 0.3;
        if (Math.abs(player.velY) < 0.5) {
            player.velY = 0;
        }
        player.jumping = false;
        player.grounded = true;
    }
    
    // Check if player is hitting blocks from below (separate check for better detection)
    if (player.velY < 0) {
        hitBlockFromBelow();
    }
    
    // Update coin animations
    for (let i = 0; i < coins.length; i++) {
        coins[i].animation = (coins[i].animation + 0.1) % (Math.PI * 2);
    }
    
    // Update enemy animations
    for (let i = 0; i < enemies.length; i++) {
        enemies[i].animation = (enemies[i].animation + 0.1) % (Math.PI * 2);
    }
    
    // Coin collection
    for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        if (!c.collected && 
            player.x < c.x + c.width &&
            player.x + player.width > c.x &&
            player.y < c.y + c.height &&
            player.y + player.height > c.y) {
            c.collected = true;
            gameState.score += 100;
            updateGameInfo();
            
            // Create enhanced particle effect
            for (let j = 0; j < 15; j++) {
                particles.push(new Particle(
                    c.x + c.width/2, 
                    c.y + c.height/2, 
                    c.color
                ));
            }
            
            // Add sparkle effect
            for (let j = 0; j < 8; j++) {
                particles.push(new Particle(
                    c.x + c.width/2, 
                    c.y + c.height/2, 
                    '#FFFFFF'
                ));
            }
        }
    }
    
    // Enemy movement and collision
    for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        
        // Move enemy with more realistic movement
        e.x += e.speed * e.direction;
        
        // Add a slight bounce effect to enemy movement
        e.y += Math.sin(e.animation * 2) * 0.5;
        
        // Reverse direction at edges or platforms
        if (e.x <= 0 || e.x + e.width >= canvas.width) {
            e.direction *= -1;
        }
        
        // Check if enemy is about to fall off a platform
        let onPlatform = false;
        for (let j = 0; j < platforms.length; j++) {
            const p = platforms[j];
            // Check if there's ground below the enemy
            if (e.x + e.width > p.x && 
                e.x < p.x + p.width && 
                Math.abs((e.y + e.height) - p.y) < 5) {
                onPlatform = true;
                break;
            }
        }
        
        // Turn around if about to fall
        if (!onPlatform && Math.random() < 0.02) {
            e.direction *= -1;
        }
        
        // Check collision with player
        if (player.x < e.x + e.width &&
            player.x + player.width > e.x &&
            player.y < e.y + e.height &&
            player.y + player.height > e.y) {
            
            // If player is jumping on enemy
            if (player.velY > 0 && player.y + player.height < e.y + e.height) {
                // Remove enemy
                enemies.splice(i, 1);
                player.velY = jumpStrength / 2; // Small bounce
                gameState.score += 200;
                updateGameInfo();
                
                // Create enhanced explosion effect
                for (let j = 0; j < 20; j++) {
                    particles.push(new Particle(
                        e.x + e.width/2, 
                        e.y + e.height/2, 
                        e.color
                    ));
                }
                
                // Add extra sparkle effect
                for (let j = 0; j < 10; j++) {
                    particles.push(new Particle(
                        e.x + e.width/2, 
                        e.y + e.height/2, 
                        '#FF0000'
                    ));
                }
            } else {
                // Player hit by enemy
                playerHit();
            }
        }
    }
    
    // Flag collision (stage completion)
    for (let i = 0; i < flags.length; i++) {
        const f = flags[i];
        if (player.x < f.x + f.width &&
            player.x + player.width > f.x &&
            player.y < f.y + f.height &&
            player.y + player.height > f.y) {
            completeStage();
        }
    }
    
    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }
}

// Handle player being hit by enemy
function playerHit() {
    gameState.lives--;
    updateGameInfo();
    
    if (gameState.lives <= 0) {
        gameState.gameOver = true;
    } else {
        // Reset player position
        player.x = 50;
        player.y = 300;
        player.velX = 0;
        player.velY = 0;
        
        // Create enhanced hit effect
        for (let i = 0; i < 25; i++) {
            particles.push(new Particle(
                player.x + player.width/2, 
                player.y + player.height/2, 
                '#FF0000'
            ));
        }
        
        // Add extra sparkle effect
        for (let i = 0; i < 15; i++) {
            particles.push(new Particle(
                player.x + player.width/2, 
                player.y + player.height/2, 
                '#FFFFFF'
            ));
        }
    }
}

// Complete current stage
function completeStage() {
    if (gameState.stage < 5) {
        gameState.stage++;
        gameState.score += 1000;
        updateGameInfo();
        setupStage(gameState.stage);
        createClouds(); // Recreate clouds for each stage
    } else {
        gameState.gameWon = true;
    }
}

// Update game info display
function updateGameInfo() {
    // Add wind indicator to game info
    const windIndicator = gameState.wind > 0.1 ? "→" : gameState.wind < -0.1 ? "←" : "•";
    gameInfo.textContent = `Stage: ${gameState.stage} | Lives: ${gameState.lives} | Score: ${gameState.score} | Wind: ${windIndicator}`;
}

// Draw a more detailed player character
function drawPlayer() {
    // Save context to restore later
    ctx.save();
    
    // Flip context if facing left
    if (player.facing === 'left') {
        ctx.translate(player.x + player.width, 0);
        ctx.scale(-1, 1);
        // Draw player with flipped context
        drawPlayerBody(0, player.y);
    } else {
        // Draw player normally
        drawPlayerBody(player.x, player.y);
    }
    
    // Restore context
    ctx.restore();
}

// Draw player body parts with more detail and animation
function drawPlayerBody(x, y) {
    // Apply bounce effect when running
    const bounce = Math.sin(player.animationState * Math.PI) * 2;
    
    // Draw hat (red)
    ctx.fillStyle = player.hatColor;
    ctx.fillRect(x + 2, y + bounce/2, player.width - 4, 10);
    
    // Draw hat stripe (white)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 2, y + 8 + bounce/2, player.width - 4, 2);
    
    // Draw face (skin)
    ctx.fillStyle = player.skinColor;
    ctx.fillRect(x + 5, y + 10 + bounce/2, 20, 10);
    
    // Draw overalls (blue)
    ctx.fillStyle = player.overallsColor;
    ctx.fillRect(x, y + 20 + bounce/2, player.width, player.height - 20);
    
    // Draw shirt (red)
    ctx.fillStyle = player.shirtColor;
    ctx.fillRect(x + 3, y + 20 + bounce/2, player.width - 6, 10);
    
    // Draw arms with animation
    ctx.fillStyle = player.skinColor;
    const armOffset = Math.sin(player.animationState * Math.PI * 2) * 3;
    ctx.fillRect(x, y + 20 + bounce/2 + armOffset, 5, 10);
    ctx.fillRect(x + player.width - 5, y + 20 + bounce/2 - armOffset, 5, 10);
    
    // Draw hands (skin)
    ctx.fillRect(x - 2, y + 25 + bounce/2 + armOffset, 7, 5);
    ctx.fillRect(x + player.width - 5, y + 25 + bounce/2 - armOffset, 7, 5);
    
    // Draw legs with walking animation
    ctx.fillStyle = player.overallsColor;
    const legOffset = Math.sin(player.animationState * Math.PI * 2) * 4;
    ctx.fillRect(x + 5, y + 30 + bounce/2 - legOffset/2, 8, 10);
    ctx.fillRect(x + 17, y + 30 + bounce/2 + legOffset/2, 8, 10);
    
    // Draw shoes (brown)
    ctx.fillStyle = '#5D4037';
    ctx.fillRect(x + 3, y + 38 + bounce/2 - legOffset/2, 10, 5);
    ctx.fillRect(x + 17, y + 38 + bounce/2 + legOffset/2, 10, 5);
    
    // Draw eyes
    ctx.fillStyle = '#000000';
    ctx.fillRect(x + 8, y + 12 + bounce/2, 3, 3);
    ctx.fillRect(x + 19, y + 12 + bounce/2, 3, 3);
    
    // Draw mustache
    ctx.fillStyle = '#5D4037';
    ctx.fillRect(x + 10, y + 16 + bounce/2, 10, 2);
    
    // Draw buttons
    ctx.fillStyle = '#000000';
    ctx.fillRect(x + 10, y + 23 + bounce/2, 3, 3);
    ctx.fillRect(x + 17, y + 23 + bounce/2, 3, 3);
}

// Draw a more detailed enemy (Goomba) with animation
function drawEnemy(enemy) {
    // Apply bounce effect to enemy movement
    const bounce = Math.sin(enemy.animation * 2) * 1;
    
    // Draw enemy body
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.arc(enemy.x + enemy.width/2, enemy.y + enemy.height/2 + bounce, enemy.width/2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw enemy eyes with directional look
    ctx.fillStyle = '#FFFFFF';
    const eyeOffset = enemy.direction * 1.5; // Eyes look in movement direction
    ctx.beginPath();
    ctx.arc(enemy.x + enemy.width/3 + eyeOffset, enemy.y + enemy.height/3 + bounce, 3, 0, Math.PI * 2);
    ctx.arc(enemy.x + 2*enemy.width/3 + eyeOffset, enemy.y + enemy.height/3 + bounce, 3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(enemy.x + enemy.width/3 + eyeOffset, enemy.y + enemy.height/3 + bounce, 1.5, 0, Math.PI * 2);
    ctx.arc(enemy.x + 2*enemy.width/3 + eyeOffset, enemy.y + enemy.height/3 + bounce, 1.5, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw feet with walking animation
    ctx.fillStyle = '#5D4037';
    const footOffset = Math.sin(enemy.animation * 4) * 2;
    ctx.fillRect(enemy.x + 5, enemy.y + enemy.height - 5 + bounce - Math.abs(footOffset)/2, 7, 5);
    ctx.fillRect(enemy.x + enemy.width - 12, enemy.y + enemy.height - 5 + bounce - Math.abs(footOffset)/2, 7, 5);
    
    // Draw mouth that changes with animation
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const mouthCurve = Math.sin(enemy.animation) * 1;
    ctx.arc(enemy.x + enemy.width/2, enemy.y + 2*enemy.height/3 + bounce + mouthCurve, 5, 0, Math.PI);
    ctx.stroke();
}

// Draw a more detailed coin with animation
function drawCoin(coin) {
    if (coin.collected) return;
    
    ctx.save();
    
    // Animate the coin with a bounce effect
    const bounce = Math.sin(coin.animation) * 3;
    
    // Add rotation effect
    const rotation = coin.animation * 2;
    ctx.translate(coin.x + coin.width/2, coin.y + coin.height/2 + bounce);
    ctx.rotate(rotation);
    
    // Draw coin base with gradient
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, coin.width/2);
    gradient.addColorStop(0, '#FFFF00'); // Bright yellow center
    gradient.addColorStop(1, '#FFD700'); // Golden edge
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, coin.width/2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw coin rim
    ctx.strokeStyle = '#D4AF37'; // Metallic rim
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, coin.width/2 - 1, 0, Math.PI * 2);
    ctx.stroke();
    
    // Draw coin details with "$" symbol
    ctx.fillStyle = '#D4AF37';
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 0);
    
    // Draw coin shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(-3, -3, 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

// Draw a more detailed platform with enhanced visuals
function drawPlatform(platform) {
    // Draw platform base with gradient
    if (platform.type === 'ground') {
        const groundGradient = ctx.createLinearGradient(platform.x, platform.y, platform.x, platform.y + platform.height);
        groundGradient.addColorStop(0, '#8BC34A'); // Light grass
        groundGradient.addColorStop(1, '#4CAF50'); // Dark grass
        ctx.fillStyle = groundGradient;
    } else {
        ctx.fillStyle = platform.color;
    }
    ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
    
    // Add 3D effect with better shading
    if (platform.type !== 'ground') {
        // Top highlight
        const topGradient = ctx.createLinearGradient(platform.x, platform.y, platform.x, platform.y + 5);
        topGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
        topGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = topGradient;
        ctx.fillRect(platform.x, platform.y, platform.width, 5);
        
        // Left highlight
        const leftGradient = ctx.createLinearGradient(platform.x, platform.y, platform.x + 5, platform.y);
        leftGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
        leftGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = leftGradient;
        ctx.fillRect(platform.x, platform.y, 5, platform.height);
        
        // Bottom shadow
        const bottomGradient = ctx.createLinearGradient(platform.x, platform.y + platform.height - 5, platform.x, platform.y + platform.height);
        bottomGradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
        bottomGradient.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
        ctx.fillStyle = bottomGradient;
        ctx.fillRect(platform.x, platform.y + platform.height - 5, platform.width, 5);
        
        // Right shadow
        const rightGradient = ctx.createLinearGradient(platform.x + platform.width - 5, platform.y, platform.x + platform.width, platform.y);
        rightGradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
        rightGradient.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
        ctx.fillStyle = rightGradient;
        ctx.fillRect(platform.x + platform.width - 5, platform.y, 5, platform.height);
    }
    
    // Add texture based on platform type
    if (platform.type === 'brick') {
        // Draw enhanced brick pattern
        ctx.strokeStyle = '#5D4037';
        ctx.lineWidth = 1;
        
        for (let i = 0; i < platform.width; i += 20) {
            for (let j = 0; j < platform.height; j += 15) {
                // Brick outline
                ctx.strokeRect(platform.x + i, platform.y + j, 20, 15);
                
                // Brick fill with gradient
                const brickGradient = ctx.createLinearGradient(
                    platform.x + i, platform.y + j, 
                    platform.x + i + 20, platform.y + j + 15
                );
                brickGradient.addColorStop(0, '#8D6E63');
                brickGradient.addColorStop(1, '#6D4C41');
                ctx.fillStyle = brickGradient;
                ctx.fillRect(platform.x + i + 1, platform.y + j + 1, 18, 13);
                
                // Brick details
                ctx.fillStyle = '#4E342E';
                ctx.fillRect(platform.x + i + 3, platform.y + j + 3, 3, 3);
                ctx.fillRect(platform.x + i + 14, platform.y + j + 8, 3, 3);
            }
        }
    } else if (platform.type === 'pipe') {
        // Draw enhanced pipe with 3D effect
        // Pipe rim highlight
        ctx.fillStyle = '#66BB6A';
        ctx.fillRect(platform.x - 3, platform.y, platform.width + 6, 3);
        ctx.fillRect(platform.x - 3, platform.y, 3, 12);
        
        // Pipe rim main
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(platform.x - 3, platform.y + 3, platform.width + 6, 9);
        
        // Pipe rim shadow
        ctx.fillStyle = '#388E3C';
        ctx.fillRect(platform.x - 3, platform.y + 9, platform.width + 6, 3);
        
        // Pipe body with gradient
        const pipeGradient = ctx.createLinearGradient(
            platform.x, platform.y + 12, 
            platform.x + platform.width, platform.y + platform.height
        );
        pipeGradient.addColorStop(0, '#2E7D32');
        pipeGradient.addColorStop(1, '#1B5E20');
        ctx.fillStyle = pipeGradient;
        ctx.fillRect(platform.x, platform.y + 12, platform.width, platform.height - 12);
        
        // Pipe opening with depth effect
        const openingGradient = ctx.createRadialGradient(
            platform.x + platform.width/2, platform.y + 12 + (platform.height - 12)/2,
            0,
            platform.x + platform.width/2, platform.y + 12 + (platform.height - 12)/2,
            platform.width/2
        );
        openingGradient.addColorStop(0, '#000000');
        openingGradient.addColorStop(1, '#212121');
        ctx.fillStyle = openingGradient;
        ctx.fillRect(platform.x + 2, platform.y + 14, platform.width - 4, platform.height - 14);
        
        // Pipe shine effect
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.arc(platform.x + 8, platform.y + 5, 3, 0, Math.PI * 2);
        ctx.fill();
    } else if (platform.type === 'ground') {
        // Draw enhanced grass details
        ctx.fillStyle = '#7CB342';
        for (let i = 0; i < platform.width; i += 25) {
            // Grass blades with varying heights
            const height = 8 + Math.random() * 4;
            ctx.fillRect(platform.x + i, platform.y - height + 2, 3, height);
        }
        
        // Draw ground texture with more detail
        ctx.fillStyle = '#5D4037';
        for (let i = 0; i < platform.width; i += 25) {
            for (let j = 10; j < platform.height; j += 20) {
                // Irregular ground patches
                const size = 4 + Math.random() * 3;
                ctx.fillRect(platform.x + i + Math.random() * 5, platform.y + j, size, size);
            }
        }
        
        // Add small flowers occasionally
        ctx.fillStyle = '#FF4081';
        for (let i = 0; i < platform.width; i += 80) {
            if (Math.random() > 0.7) {
                // Flower stem
                ctx.fillRect(platform.x + i + 10, platform.y - 10, 2, 10);
                // Flower petals
                ctx.beginPath();
                ctx.arc(platform.x + i + 11, platform.y - 12, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
}

// Draw breakable blocks with enhanced visuals
function drawBreakableBlock(block) {
    // Draw block base with gradient
    const gradient = ctx.createLinearGradient(block.x, block.y, block.x + block.width, block.y + block.height);
    gradient.addColorStop(0, '#FFB74D'); // Lighter orange
    gradient.addColorStop(1, '#F57C00'); // Darker orange
    ctx.fillStyle = gradient;
    ctx.fillRect(block.x, block.y, block.width, block.height);
    
    // Draw 3D effect with better shading
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'; // Highlight
    ctx.fillRect(block.x, block.y, block.width, 3);
    ctx.fillRect(block.x, block.y, 3, block.height);
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'; // Shadow
    ctx.fillRect(block.x, block.y + block.height - 3, block.width, 3);
    ctx.fillRect(block.x + block.width - 3, block.y, 3, block.height);
    
    // Draw question mark with better styling
    ctx.fillStyle = '#5D4037';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', block.x + block.width/2, block.y + block.height/2);
    
    // Add shine effect
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(block.x + 8, block.y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
}

// Draw used blocks (after being hit) with enhanced visuals
function drawUsedBlock(block) {
    // Draw block base with gradient
    const gradient = ctx.createLinearGradient(block.x, block.y, block.x + block.width, block.y + block.height);
    gradient.addColorStop(0, '#BDBDBD'); // Lighter gray
    gradient.addColorStop(1, '#757575'); // Darker gray
    ctx.fillStyle = gradient;
    ctx.fillRect(block.x, block.y, block.width, block.height);
    
    // Draw 3D effect with better shading
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'; // Highlight
    ctx.fillRect(block.x, block.y, block.width, 2);
    ctx.fillRect(block.x, block.y, 2, block.height);
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'; // Shadow
    ctx.fillRect(block.x, block.y + block.height - 2, block.width, 2);
    ctx.fillRect(block.x + block.width - 2, block.y, 2, block.height);
    
    // Draw used indicator
    ctx.fillStyle = '#424242';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×', block.x + block.width/2, block.y + block.height/2);
    
    // Add subtle texture
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    for (let i = 0; i < block.width; i += 4) {
        for (let j = 0; j < block.height; j += 4) {
            if (Math.random() > 0.7) {
                ctx.fillRect(block.x + i, block.y + j, 2, 2);
            }
        }
    }
}

// Draw a more detailed flag with enhanced visuals
function drawFlag(flag) {
    // Draw pole with 3D effect
    // Pole base highlight
    ctx.fillStyle = '#EEEEEE';
    ctx.fillRect(flag.x - 5, flag.y, 2, flag.height);
    
    // Main pole
    const poleGradient = ctx.createLinearGradient(flag.x - 3, flag.y, flag.x + 2, flag.y);
    poleGradient.addColorStop(0, '#BDBDBD');
    poleGradient.addColorStop(1, '#9E9E9E');
    ctx.fillStyle = poleGradient;
    ctx.fillRect(flag.x - 3, flag.y, 5, flag.height);
    
    // Pole shadow
    ctx.fillStyle = '#757575';
    ctx.fillRect(flag.x + 2, flag.y, 1, flag.height);
    
    // Draw flag with wave effect
    ctx.fillStyle = flag.color;
    ctx.beginPath();
    ctx.moveTo(flag.x, flag.y);
    
    // Create a wavy flag effect
    const waveAmount = Math.sin(Date.now() / 200) * 3;
    ctx.lineTo(flag.x + 25, flag.y + 10 + waveAmount);
    ctx.lineTo(flag.x + 20, flag.y + 15 + waveAmount/2);
    ctx.lineTo(flag.x, flag.y + 20);
    ctx.closePath();
    ctx.fill();
    
    // Add flag details
    ctx.strokeStyle = '#B71C1C'; // Darker red border
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Add shine effect to flag
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.moveTo(flag.x, flag.y + 2);
    ctx.lineTo(flag.x + 20, flag.y + 8 + waveAmount);
    ctx.lineTo(flag.x + 18, flag.y + 12 + waveAmount/2);
    ctx.lineTo(flag.x + 2, flag.y + 10);
    ctx.closePath();
    ctx.fill();
    
    // Draw flag base/platform
    ctx.fillStyle = '#795548';
    ctx.fillRect(flag.x - 8, flag.y + flag.height - 10, 16, 10);
    
    // Add 3D effect to base
    ctx.fillStyle = '#5D4037';
    ctx.fillRect(flag.x - 8, flag.y + flag.height - 10, 16, 3);
    ctx.fillRect(flag.x - 8, flag.y + flag.height - 10, 3, 10);
    ctx.fillRect(flag.x - 8, flag.y + flag.height - 3, 16, 3);
    ctx.fillRect(flag.x + 5, flag.y + flag.height - 10, 3, 10);
}

// Render game objects
function render() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw enhanced background with sky effects
    // Sky gradient
    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGradient.addColorStop(0, '#87CEEB'); // Light blue at top
    skyGradient.addColorStop(1, '#6B8CFF'); // Purple-blue at bottom
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Add some clouds in the background
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 5; i++) {
        const x = (i * 200 + Date.now() / 50) % (canvas.width + 200) - 100;
        const y = 50 + i * 30;
        ctx.beginPath();
        ctx.arc(x, y, 20, 0, Math.PI * 2);
        ctx.arc(x + 15, y - 10, 15, 0, Math.PI * 2);
        ctx.arc(x + 30, y, 20, 0, Math.PI * 2);
        ctx.arc(x + 15, y + 10, 15, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Add sun
    const sunX = canvas.width - 100;
    const sunY = 80;
    // Sun glow
    ctx.fillStyle = 'rgba(255, 255, 0, 0.2)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 40, 0, Math.PI * 2);
    ctx.fill();
    // Sun
    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw platforms
    for (let i = 0; i < platforms.length; i++) {
        drawPlatform(platforms[i]);
    }
    
    // Draw breakable blocks
    for (let i = 0; i < breakableBlocks.length; i++) {
        drawBreakableBlock(breakableBlocks[i]);
    }
    
    // Draw used blocks
    for (let i = 0; i < usedBlocks.length; i++) {
        drawUsedBlock(usedBlocks[i]);
    }
    
    // Draw coins
    for (let i = 0; i < coins.length; i++) {
        drawCoin(coins[i]);
    }
    
    // Draw enemies
    for (let i = 0; i < enemies.length; i++) {
        drawEnemy(enemies[i]);
    }
    
    // Draw flags
    for (let i = 0; i < flags.length; i++) {
        drawFlag(flags[i]);
    }
    
    // Draw player
    drawPlayer();
    
    // Draw particles
    for (let i = 0; i < particles.length; i++) {
        particles[i].draw();
    }
    
    // Draw game over or win message
    if (gameState.gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.font = '36px "Press Start 2P"';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width/2, canvas.height/2 - 20);
        
        ctx.font = '18px "Press Start 2P"';
        ctx.fillText(`Score: ${gameState.score}`, canvas.width/2, canvas.height/2 + 20);
        ctx.fillText('Press R to restart', canvas.width/2, canvas.height/2 + 60);
    } else if (gameState.gameWon) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.font = '36px "Press Start 2P"';
        ctx.fillStyle = '#FFD700';
        ctx.textAlign = 'center';
        ctx.fillText('YOU WIN!', canvas.width/2, canvas.height/2 - 40);
        
        ctx.font = '24px "Press Start 2P"';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(`Final Score: ${gameState.score}`, canvas.width/2, canvas.height/2);
        ctx.fillText('Press R to restart', canvas.width/2, canvas.height/2 + 40);
    }
}

// Game loop
function gameLoop(timestamp) {
    if (!gameState.gameOver && !gameState.gameWon) {
        update(timestamp);
    }
    render();
    
    // Handle restart
    if ((gameState.gameOver || gameState.gameWon) && (keys[82])) { // R key
        resetGame();
    }
    
    requestAnimationFrame(gameLoop);
}

// Reset game to initial state
function resetGame() {
    gameState.stage = 1;
    gameState.lives = 3;
    gameState.score = 0;
    gameState.gameOver = false;
    gameState.gameWon = false;
    gameState.lastTime = 0;
    gameState.wind = 0;
    gameState.windChangeTimer = 0;
    updateGameInfo();
    setupStage(gameState.stage);
    createClouds();
}

// Start the game
init();