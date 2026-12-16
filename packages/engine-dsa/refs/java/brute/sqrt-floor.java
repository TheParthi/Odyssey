import java.util.*;

class Solution {
    public int solve(int n) {
        int ans = 0;
        for (long i = 1; i <= n; i++) {
            if (i * i <= n) ans = (int) i;
            else break;
        }
        return ans;
    }
}
