import java.util.*;

class Solution {
    private long area(long r) {
        return 314 * r * r / 100;
    }

    private long area(long l, long b) {
        return l * b;
    }

    public int[] solve(int r, int l, int b) {
        return new int[] {(int) area(r), (int) area(l, b)};
    }
}
