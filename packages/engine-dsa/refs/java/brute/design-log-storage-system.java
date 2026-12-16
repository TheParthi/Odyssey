import java.util.*;

class Solution {
    private static final String[] FIELDS = { "Year", "Month", "Day", "Hour", "Minute", "Second" };
    private final List<int[]> entries = new ArrayList<>();

    public Solution() {
    }

    public void put(int a1, String a2) {
        String[] bits = a2.split(":");
        int[] row = new int[7];
        row[0] = a1;
        for (int i = 0; i < 6; i++) row[i + 1] = Integer.parseInt(bits[i]);
        entries.add(row);
    }

    public int[] get(String a1, String a2, String a3) {
        int g = 0;
        for (int i = 0; i < FIELDS.length; i++) if (FIELDS[i].equals(a3)) g = i + 1;
        int[] s = parse(a1);
        int[] e = parse(a2);
        List<Integer> ids = new ArrayList<>();
        for (int[] row : entries) {
            int[] parts = Arrays.copyOfRange(row, 1, 7);
            boolean lowOk = compare(parts, s, g) >= 0;
            boolean highOk = compare(parts, e, g) <= 0;
            if (lowOk && highOk) ids.add(row[0]);
        }
        Collections.sort(ids);
        int[] res = new int[ids.size()];
        for (int i = 0; i < res.length; i++) res[i] = ids.get(i);
        return res;
    }

    private int[] parse(String ts) {
        String[] bits = ts.split(":");
        int[] out = new int[6];
        for (int i = 0; i < 6; i++) out[i] = Integer.parseInt(bits[i]);
        return out;
    }

    private int compare(int[] x, int[] y, int g) {
        for (int f = 0; f < g; f++) {
            if (x[f] != y[f]) return x[f] - y[f];
        }
        return 0;
    }
}
