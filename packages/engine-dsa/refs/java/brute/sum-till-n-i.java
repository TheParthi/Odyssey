import java.util.*;

class Solution {
    public int solve(int N) {
        int total = 0;
        for (int i = 1; i <= N; i++) total += i;
        return total;
    }
}
