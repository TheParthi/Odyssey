import java.util.*;

class Solution {
    public String[][] solve(String[] strs) {
        boolean[] used = new boolean[strs.length];
        List<String[]> result = new ArrayList<>();
        for (int i = 0; i < strs.length; i++) {
            if (used[i]) {
                continue;
            }
            String key = sorted(strs[i]);
            List<String> group = new ArrayList<>();
            group.add(strs[i]);
            used[i] = true;
            for (int j = i + 1; j < strs.length; j++) {
                if (!used[j] && sorted(strs[j]).equals(key)) {
                    group.add(strs[j]);
                    used[j] = true;
                }
            }
            result.add(group.toArray(new String[0]));
        }
        return result.toArray(new String[0][]);
    }

    private String sorted(String s) {
        char[] c = s.toCharArray();
        Arrays.sort(c);
        return new String(c);
    }
}
