import java.util.*;

class Solution {
    public int solve(int n, int k) {
        int x = n, count = 0;
        while (x != 0) { x &= x - 1; count++; }
        return count * k;
    }
}
