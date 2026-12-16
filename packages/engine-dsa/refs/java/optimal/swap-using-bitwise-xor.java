import java.util.*;

class Solution {
    public int[] solve(int a, int b) {
        int x = a, y = b;
        x = x ^ y;
        y = x ^ y;
        x = x ^ y;
        return new int[] {x, y};
    }
}
