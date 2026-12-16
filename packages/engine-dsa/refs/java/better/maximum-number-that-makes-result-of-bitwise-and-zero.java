import java.util.*;

class Solution {
    public int solve(int n) {
        int x = n, acc = n;
        while (acc != 0) {
            x = x - 1;
            acc &= x;
        }
        return x;
    }
}
