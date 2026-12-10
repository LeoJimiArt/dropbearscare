class DropBear {
  // This function constructs a new Drop Bear object
  constructor() {
    // Construct object on random Xpos
    this.x = random(width);
    this.y = -200;
    // construct Drop Bear at random size 
    this.size = random(110, 170);
    // Velocity variable to control speed and increase with score val
    vel = random(11, 19) + score / 15;
    this.passed = false;
  }
  // this function updates the object position
  // moving the Drop Bear down
  update() {
    this.y += vel;
  }
  // Parameters to determine when object is offscreen
  offscreen() {
    return this.y > height + this.size;
  }

  // This function determines when player object is hit
  //(collision) using both objects values
  hits(player) {
    let d = dist(this.x, this.y, player.x, player.y + 50);
    return d < this.size / 5 + player.size / 5;
  }
  // Function to determine when Drop Bear passes player
  passes(player) {
    // If Drop bear passes player Ypos + 15 
    if (!this.passed && this.y > player.y + 15) {
      this.passed = true;
      return true;
    } else {
      return false;
    }
  }
  // Display object in sketch using images
  display() {
    push();
    // Increase backdrop saturation as Drop Bear
    // gets close to player
    tint(100, 180 - this.y / 4, 100);
    image(backdrop, this.x, this.y - randomGaussian(1), this.size, this.size);
    pop();
    image(bearimg, this.x, this.y, this.size, this.size);
  }
}
