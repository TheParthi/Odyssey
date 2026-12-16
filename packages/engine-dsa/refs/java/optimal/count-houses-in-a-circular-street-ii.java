import java.util.*;

class Street {
    int[] doors; int at = 0;
    Street(int[] d) { doors = d.clone(); }
    boolean isDoorOpen() { return doors[at] == 1; }
    void closeDoor() { doors[at] = 0; }
    void moveRight() { at = (at + 1) % doors.length; }
}

class Solution {
    public int solve(int[] doors, int k) {
        Street street = new Street(doors);
        boolean open = street.isDoorOpen();
        while (!open) { street.moveRight(); open = street.isDoorOpen(); }
        int answer = 0;
        for (int step = 1; step <= k; step++) {
            street.moveRight();
            open = street.isDoorOpen();
            if (open) { answer = step; street.closeDoor(); }
        }
        return answer;
    }
}
