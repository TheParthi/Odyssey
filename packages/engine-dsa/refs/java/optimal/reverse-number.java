import java.util.*;

class Solution {
    public int solve(int n) {
        long rev = 0;
        while (n > 0) {
            rev = rev * 10 + n % 10;
            n /= 10;
        }
        return (int) rev;
    }
}
