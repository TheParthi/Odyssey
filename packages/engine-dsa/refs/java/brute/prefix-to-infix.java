import java.util.*;

class Solution {
    private boolean isOp(String t) {
        return t.length() == 1 && "+-*/^".indexOf(t.charAt(0)) >= 0;
    }

    public String solve(String s) {
        List<String> parts = new ArrayList<>();
        for (char c : s.toCharArray()) parts.add(String.valueOf(c));
        while (parts.size() > 1) {
            int k = parts.size() - 1;
            while (!isOp(parts.get(k))) k--;
            String joined = "(" + parts.get(k + 1) + parts.get(k) + parts.get(k + 2) + ")";
            parts.subList(k, k + 3).clear();
            parts.add(k, joined);
        }
        return parts.isEmpty() ? "" : parts.get(0);
    }
}
