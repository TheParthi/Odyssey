import java.util.*;

class Solution {
    public String[] solve(int n) {
        List<String> out = new ArrayList<>();
        int len = 2 * n;
        for (int mask = 0; mask < (1 << len); mask++) {
            StringBuilder sb = new StringBuilder(Integer.toBinaryString(mask));
            while (sb.length() < len) sb.insert(0, '0');
            for (int i = 0; i < sb.length(); i++) sb.setCharAt(i, sb.charAt(i) == '0' ? '(' : ')');
            int bal = 0;
            boolean ok = true;
            for (int i = 0; i < sb.length() && ok; i++) {
                bal += sb.charAt(i) == '(' ? 1 : -1;
                if (bal < 0) ok = false;
            }
            if (ok && bal == 0) out.add(sb.toString());
        }
        return out.toArray(new String[0]);
    }
}
