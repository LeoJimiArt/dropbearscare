class Player {
  // This function constructs the player object
  constructor() {
    // place player in middle of screen
    this.x = width / 2;
    this.y = 660;
    this.size = 90;
  }
  // Update the player object in response to user input
  update() {
    // variable created to determine if sound plays
    let movesound = random(1);
    // grant player score points (summon) if keyIsDown
    if (keyIsPressed && key == "3") {
      // update score with additional score points
      score = score + 0.06;
      this.x += random(-2, 2);
    }
    // move player position left
    if (keyIsDown(LEFT_ARROW)) {
      this.x -= 25;
      if (movesound < 0.3) {
        Move.play();
      }
      // move player position right
    } else if (keyIsDown(RIGHT_ARROW)) {
      this.x += 25;
      if (movesound < 0.3) {
        Move.play();
      }
    }
    // constrain player within X parameters
    this.x = constrain(this.x, 40, 535);
  }
  // Function to display object in sketch using images.
  // Player image is changed in relation to user 
  // update() input
  display() {
    if (keyIsPressed && key == "3") {
      image(playerUp, this.x, this.y, this.size, this.size);
    } else if (keyIsDown(LEFT_ARROW)) {
      image(playerL, this.x, this.y, this.size, this.size);
    } else if (keyIsDown(RIGHT_ARROW)) {
      image(playerR, this.x, this.y, this.size, this.size);
    } else image(playerimg, this.x, this.y, this.size, this.size);
  }
}
