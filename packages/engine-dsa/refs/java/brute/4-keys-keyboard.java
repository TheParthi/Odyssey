import java.util.*;

class Solution {
    public int solve(int n) {
        return (int) best(n, 0, 0);
    }

    private long best(int left, long screen, long buffer) {
        if (left == 0) return screen;
        long most = best(left - 1, screen + 1, buffer);
        if (buffer > 0) most = Math.max(most, best(left - 1, screen + buffer, buffer));
        if (left >= 2 && screen > 0) most = Math.max(most, best(left - 2, screen, screen));
        return most;
    }
}
