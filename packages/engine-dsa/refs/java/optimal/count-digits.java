import java.util.*;

class Solution {
    public int solve(int n) {
        if (n == 0) return 1;
        return (int) Math.floor(Math.log10(n)) + 1;
    }
}
