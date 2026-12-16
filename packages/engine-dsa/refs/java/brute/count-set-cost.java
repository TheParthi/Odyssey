import java.util.*;

class Solution {
    public int solve(int n, int k) {
        int count = 0;
        for (int b = 0; b < 31; b++) if (((n >> b) & 1) == 1) count++;
        return count * k;
    }
}
