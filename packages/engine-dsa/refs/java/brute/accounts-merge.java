import java.util.*;

class Solution {
    public String[][] solve(String[][] accounts) {
        List<String> names = new ArrayList<>();
        List<Set<String>> emails = new ArrayList<>();
        for (String[] a : accounts) {
            names.add(a[0]);
            Set<String> s = new LinkedHashSet<>();
            for (int i = 1; i < a.length; i++) s.add(a[i]);
            emails.add(s);
        }
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int i = 0; i < emails.size(); i++) {
                for (int j = emails.size() - 1; j > i; j--) {
                    boolean shares = false;
                    for (String e : emails.get(j)) if (emails.get(i).contains(e)) { shares = true; break; }
                    if (!shares) continue;
                    emails.get(i).addAll(emails.get(j));
                    emails.remove(j);
                    names.remove(j);
                    changed = true;
                }
            }
        }
        List<String[]> out = new ArrayList<>();
        for (int g = 0; g < names.size(); g++) {
            List<String> sorted = new ArrayList<>(emails.get(g));
            Collections.sort(sorted);
            String[] row = new String[sorted.size() + 1];
            row[0] = names.get(g);
            for (int i = 0; i < sorted.size(); i++) row[i + 1] = sorted.get(i);
            out.add(row);
        }
        out.sort((a, b) -> a[0].equals(b[0]) ? a[1].compareTo(b[1]) : a[0].compareTo(b[0]));
        return out.toArray(new String[0][]);
    }
}
