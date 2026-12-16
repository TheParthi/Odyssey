import java.util.*;

class Solution {
    public int[] solve(int a, int b) {
        int x = a, y = b;
        int temp = x;
        x = y;
        y = temp;
        return new int[]{x, y};
    }
}
