import java.util.*;

class BruteStreet {
    private final int[] doors;
    private int at = 0;
    BruteStreet(int[] doors) { this.doors = doors.clone(); }
    boolean isDoorOpen() { return doors[at] == 1; }
    void openDoor() { doors[at] = 1; }
    void closeDoor() { doors[at] = 0; }
    void moveRight() { at = (at + 1) % doors.length; }
    void moveLeft() { at = (at + doors.length - 1) % doors.length; }
}

class Solution {
    public int solve(int[] doors, int k) {
        BruteStreet street = new BruteStreet(doors);
        for (int step = 0; step < k; step++) { street.closeDoor(); street.moveRight(); }
        street.openDoor();
        for (int d = 1; d <= k; d++) {
            for (int s = 0; s < d; s++) street.moveRight();
            boolean open = street.isDoorOpen();
            for (int s = 0; s < d; s++) street.moveLeft();
            if (open) return d;
        }
        return 0;
    }
}
