import java.util.*;

class Solution {
    public String[] solve(int n) {
        List<String> out = new ArrayList<>();
        for (int x = 0; x < (1 << n); x++) {
            StringBuilder sb = new StringBuilder(Integer.toBinaryString(x));
            while (sb.length() < n) sb.insert(0, '0');
            String s = sb.toString();
            if (!s.contains("11")) out.add(s);
        }
        return out.toArray(new String[0]);
    }
}
