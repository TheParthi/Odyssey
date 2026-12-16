import java.util.*;

class Solution {
    public String[] solve(String ip, int n) {
        long x = 0;
        for (String p : ip.split("\\.")) x = x * 256 + Long.parseLong(p);
        long left = n;
        List<String> out = new ArrayList<>();
        while (left > 0) {
            long step = x == 0 ? (1L << 32) : (x & -x);
            while (step > left) step /= 2;
            int len = 32 - Long.numberOfTrailingZeros(step);
            out.add((x >>> 24 & 255) + "." + (x >>> 16 & 255) + "." + (x >>> 8 & 255) + "." + (x & 255) + "/" + len);
            x += step;
            left -= step;
        }
        return out.toArray(new String[0]);
    }
}
