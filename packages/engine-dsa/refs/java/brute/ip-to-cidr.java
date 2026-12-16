import java.util.*;

class Solution {
    public String[] solve(String ip, int n) {
        String[] p = ip.split("\\.");
        long x = 0;
        for (String s : p) x = x * 256 + Long.parseLong(s);
        long left = n;
        List<String> out = new ArrayList<>();
        while (left > 0) {
            int len;
            long size = 1;
            for (len = 0; len <= 32; len++) {
                size = 1L << (32 - len);
                if (x % size == 0 && size <= left) break;
            }
            out.add((x / 16777216) + "." + (x / 65536 % 256) + "." + (x / 256 % 256) + "." + (x % 256) + "/" + len);
            x += size;
            left -= size;
        }
        return out.toArray(new String[0]);
    }
}
