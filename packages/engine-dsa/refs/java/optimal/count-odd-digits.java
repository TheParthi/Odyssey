import java.util.*;

class Solution {
    public int solve(int n) {
        int odd = 0;
        while (n > 0) {
            if ((n % 10) % 2 == 1) odd++;
            n /= 10;
        }
        return odd;
    }
}
