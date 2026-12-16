import java.util.*;

class Solution {
    public int solve(int n) {
        if (n == 0) return 0;
        return 1 + (n - 1) % 9;
    }
}
