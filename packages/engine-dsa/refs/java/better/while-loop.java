import java.util.*;

class Solution {
    public int solve(int d) {
        int n = d == 0 ? 10 : d, found = 0, sum = 0;
        while (found < 50) { sum += n; found++; n += 10; }
        return sum;
    }
}
