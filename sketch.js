/* This sketch is a game where you control a player
 * to avoid falling Drop Bears. The goal to score
 * as high as you can.
 * Leo Williams Kolas, n11066911, QUT
 *
 * Sketch code informed by DXB211 general class content.
 * Objects code drawn from:
 * https://editor.p5js.org/creativecoding/sketches/ZsWdIfrpp
 * Object collision code drawn from:
 * https://editor.p5js.org/creativecoding/sketches/WAfX9-noj
 * Game states code drawn from:
 * https://editor.p5js.org/creativecoding/sketches/viFxjHAJV
 *
 * Control for computer:
 * Left button = keyboard 1
 * Middle button = keyboard 2
 * Right button = keyboard 3
 * Joystick = left/right arrow keys.
 *
 * See instructions.txt file for more info.
 */

// decalre constants for the game states
const START = 0;
const GAME = 1;
const OVER = 2;

// The game starts by showing a 'start' screen.
let state = START;

// Variables for game objects and variables
let player;
// array to hold Drop Bears
let bears = [];
// Variable to hold score
let score = 0;
// variable to control the Drop Bear speed
let vel;

// This functions loads the sketch media to
// increase peformance
function preload() {
  font = loadFont("PressStart2P-Regular.ttf");

  // Sketch audio
  track = loadSound("levels by gumbell low.mp3");
  Move = loadSound("SFX_Jump_22.wav");
  Roar = loadSound("bear1.m4a");
  Rustle = loadSound("treenoise.mp3");
  // Background image
  BGimg = loadImage("code bgv3.jpg");
  // Drop Bear images
  bearimg = loadImage("dropbearv4.png");
  backdrop = loadImage("backdropv6.png");
  // Player images
  playerimg = loadImage("player low.png");
  playerL = loadImage("playerL low.png");
  playerR = loadImage("playerR low.png");
  playerUp = loadImage("playerUp.png");
}

function setup() {
  createCanvas(576, 720);
  colorMode(HSB);
  imageMode(CENTER);
  textAlign(CENTER, CENTER);
  textFont(font);
  noStroke();
  // CreateAudio() used to control volume
  track = createAudio("levels by gumbell low.mp3");
  track.volume(0.5);
  Rustle = createAudio("treenoise.mp3");
  Rustle.volume(0.1);
  // Play sketch background music as a loop
  track.loop();

  setupGame();
}
// Function used to clear data for new game
function setupGame() {
  score = 0;
  player = new Player();
  // clear bear array
  bears.length = 0;
}

function draw() {
  // Run through state variables to determine
  // what screen to draw for the game
  if (state === START) {
    drawStart();
    setupGame();
  } else if (state === GAME) {
    drawGame();
  } else if (state === OVER) {
    drawOver();
  }
}
// Draw game start screen overviewing controls etc
function drawStart() {
  push();
  // Darken background image
  tint(159, 50, 30);
  // resize background to fit sketch 
  BGimg.resize(width, height);
  image(BGimg, width / 2, height / 2);
  pop();
  // Draw sign eyes if millis > 1500 
  if (millis() > 1500) {
    fill(60, 90, 90);
    rect(11, 426, 6, 6);
    rect(34, 426, 6, 6);
  }
  textSize(35);
  textAlign(CENTER);
  fill(10, 100, 100);
  // Add random value to Xpos to shake text
  text("DROP BEAR SCARE", width / 2 + random(2), 120);
  textSize(18);
  text("CONTROLS:", width / 2, 350);

  textAlign(CENTER);
  fill(0, 5, 100);
  text("PRESS MIDDLE BUTTON TO PLAY", width / 2, 200);
  text("USE THE JOYSTICK TO", width / 2, 410);
  text("EVADE THE DROP BEARS", width / 2, 440);
  text("PRESS RIGHT BUTTON WHILE", width / 2, 510);
  text("STILL TO EARN BONUS POINTS", width / 2, 540);

  push();
  // Random added to hue to change colour
  fill(random(50, 150), 100, 100);
  text("WORLD RECORD = 201", width / 2, 270);
  pop();

  fill(100, 100, 40);
  textSize(8);
  text("GAME BY LEO KOLAS", width / 2, 700);

  // Start game state if 2 is pressed
  if (keyIsPressed && key == "2") {
    state = GAME;
  }
}

function drawGame() {
  background(220);

  BGimg.resize(width, height);
  image(BGimg, width / 2, height / 2);

  push();
  // score variable used to change sign eye colour
  // and size overtime
  let eyeg = score / 25;
  fill(80 - score, 90, 90);
  rect(11, 426, 6 + eyeg, 6 + eyeg);
  rect(34, 426, 6 + eyeg, 6 + eyeg);
  pop();

  // update and show player object
  player.update();
  player.display();
  // display Drop Bear object from bear array
  for (let bear of bears) {
    bear.display();
  }
  // Variables to increase new Drop Bears with score  
  let increase = score / 2500;
  let chance = random(1);
  let falling = chance - increase;

  // add new Drop Bear if value < 0.02
  if (falling < 0.02) {
    // Add Drop Bear object to bear array
    bears.push(new DropBear());
    Rustle.play();
  }
  // For loop used to remove Drop Bear from aray 
  // once offscreen
  for (let i = bears.length - 1; i >= 0; i--) {
    bears[i].update();
    if (bears[i].offscreen()) {
      bears.splice(i, 1);
    }
    //Collision detection between Player and Drop Bear object
    else if (bears[i].hits(player)) {
      Roar.play();
    // triger gameover if player is hit
      state = OVER;
    } else if (bears[i].passes(player)) {
      // update score if Drop Bear passes player
      score++;
    }
  }

  // display score
  textSize(25);
  textAlign(LEFT);
  // Change hue as score increases
  fill(110 - score, 100, 100);
  // Round score value to whole number
  text("SCORE: " + round(score, 0), 10, 20);
}
function drawOver() {
  push();
  tint(0, 0, 80);
  image(BGimg, width / 2, height / 2);
  pop();

  // Display on screen Drop Bears from game 
  for (let bear of bears) {
    bear.display();
  }
 // rgba called to control opacity 
  fill("rgba(0,255,0, 0.7)");
  rect(0, 190, width, 290);

  textSize(60 + random(1));
  textAlign(CENTER);
  fill(10, 100, 100);
  text("GAME OVER", width / 2, 285);

  textSize(15);
  textAlign(CENTER);
  fill(0, 0, 0);
  text("PRESS MIDDLE BUTTON TO PLAY AGAIN", width / 2, 350);
  text("PRESS LEFT BUTTON FOR MENU", width / 2, 400);
  text("PHEW! YOU DESERVE SOME FOOD", width / 2, 220);

  textSize(30);
  textAlign(CENTER);
  fill(10, 100, 100);
  text("SCORE:" + round(score, 0), width / 2, 450);
  // Return to start state 
  if (keyIsPressed && key == "1") {
    state = START;
  }
  // Return to game state and call setupGame function 
  if (keyIsPressed && key == "2") {
    state = GAME;
    setupGame();
  }
}
