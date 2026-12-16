import java.util.*;

class Solution {
    public int solve(int num) {
        if (num < 10) return num;
        long rest = num, ans = 0, place = 1;
        for (int d = 9; d >= 2; d--) {
            while (rest % d == 0) {
                rest /= d;
                ans += d * place;
                place *= 10;
                if (ans > 2147483647L) return 0;
            }
        }
        if (rest != 1) return 0;
        return (int) ans;
    }
}
