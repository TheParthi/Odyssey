import java.util.*;

class Solution {
    public int solve(int n) {
        long p = 1;
        while (p * 2 <= n) p *= 2;
        return (int) (p - 1);
    }
}
