import java.util.*;

class Solution {
    public int solve(int[] doors, int k) {
        Street street = new Street(doors);
        boolean open = street.isDoorOpen();
        while (!open) {
            street.moveRight();
            open = street.isDoorOpen();
        }
        boolean[] seen = new boolean[k];
        for (int step = 1; step <= k; step++) {
            street.moveRight();
            open = street.isDoorOpen();
            seen[step - 1] = open;
            if (open) {
                street.closeDoor();
            }
        }
        int answer = 0;
        for (int step = 1; step <= k; step++) {
            if (seen[step - 1]) {
                answer = step;
            }
        }
        return answer;
    }
}

class Street {
    private final int[] doors;
    private int at = 0;

    Street(int[] doors) {
        this.doors = doors.clone();
    }

    boolean isDoorOpen() {
        return doors[at] == 1;
    }

    void closeDoor() {
        doors[at] = 0;
    }

    void moveRight() {
        at = (at + 1) % doors.length;
    }
}
