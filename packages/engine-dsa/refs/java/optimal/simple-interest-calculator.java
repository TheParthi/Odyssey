import java.util.*;

class Solution {
    public String solve(int P, int R, int Y) {
        long total = (long) P * R * Y;
        String sign = total < 0 ? "-" : "";
        long t = Math.abs(total);
        return sign + (t / 100) + "." + String.format("%02d", t % 100);
    }
}
