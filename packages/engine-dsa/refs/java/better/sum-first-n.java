import java.util.*;

class Solution {
    public int solve(int n) {
        int sum = 0;
        for (int k = 1; k <= n; k++) sum += k;
        return sum;
    }
}
