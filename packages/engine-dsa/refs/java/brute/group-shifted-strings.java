import java.util.*;

class Solution {
    public String[][] solve(String[] strings) {
        boolean[] used = new boolean[strings.length];
        List<String[]> groups = new ArrayList<>();
        for (int i = 0; i < strings.length; i++) {
            if (used[i]) {
                continue;
            }
            List<String> group = new ArrayList<>();
            group.add(strings[i]);
            used[i] = true;
            String a = strings[i];
            for (int j = i + 1; j < strings.length; j++) {
                String b = strings[j];
                if (used[j] || b.length() != a.length()) {
                    continue;
                }
                int shift = (b.charAt(0) - a.charAt(0) + 26) % 26;
                boolean match = true;
                for (int c = 1; c < a.length(); c++) {
                    if ((a.charAt(c) - 'a' + shift) % 26 != b.charAt(c) - 'a') {
                        match = false;
                        break;
                    }
                }
                if (match) {
                    group.add(b);
                    used[j] = true;
                }
            }
            groups.add(group.toArray(new String[0]));
        }
        return groups.toArray(new String[0][]);
    }
}
