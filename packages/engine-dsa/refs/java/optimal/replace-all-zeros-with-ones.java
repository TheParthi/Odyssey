import java.util.*;

class Solution {
    public int solve(int n) {
        long rest = n, place = 1, result = 0;
        while (rest > 0) {
            long d = rest % 10;
            if (d == 0) d = 1;
            result += d * place;
            place *= 10;
            rest /= 10;
        }
        return (int) result;
    }
}
