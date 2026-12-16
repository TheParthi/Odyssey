import java.util.*;

class Solution {
    public int solve(int d) {
        int found = 0, sum = 0;
        for (int n = 1; found < 50; n++) if (n % 10 == d) { found++; sum += n; }
        return sum;
    }
}
