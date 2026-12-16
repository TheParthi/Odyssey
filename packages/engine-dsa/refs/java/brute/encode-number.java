import java.util.*;

class Solution {
    public String solve(int num) {
        ArrayList<Integer> code = new ArrayList<>();
        for (int i = 0; i < num; i++) {
            int k = code.size() - 1;
            while (k >= 0 && code.get(k) == 1) { code.set(k, 0); k--; }
            if (k < 0) code.add(0, 0);
            else code.set(k, 1);
        }
        StringBuilder sb = new StringBuilder();
        for (int d : code) sb.append(d);
        return sb.toString();
    }
}
