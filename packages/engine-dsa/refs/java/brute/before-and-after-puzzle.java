import java.util.*;

class Solution {
    public String[] solve(String[] phrases) {
        Set<String> found = new HashSet<>();
        for (int i = 0; i < phrases.length; i++) {
            for (int j = 0; j < phrases.length; j++) {
                String[] a = phrases[i].split(" ", -1);
                String[] b = phrases[j].split(" ", -1);
                if (i != j && a[a.length - 1].equals(b[0])) {
                    StringBuilder sb = new StringBuilder(phrases[i]);
                    for (int k = 1; k < b.length; k++) {
                        sb.append(' ').append(b[k]);
                    }
                    found.add(sb.toString());
                }
            }
        }
        List<String> out = new ArrayList<>(found);
        Collections.sort(out);
        return out.toArray(new String[0]);
    }
}
