import java.util.*;

class Solution {
    private final ArrayList<String[]> rows = new ArrayList<>();

    public Solution() {
    }

    public String count() {
        return String.valueOf(rows.size());
    }

    public String addBack(String a1, String a2, String a3, String a4, int a5, String a6) {
        rows.add(new String[]{a1, a2, a3, a4, String.valueOf(a5), a6});
        return "null";
    }

    public String addFront(String a1, String a2, String a3, String a4, int a5, String a6) {
        rows.add(0, new String[]{a1, a2, a3, a4, String.valueOf(a5), a6});
        return "null";
    }

    public String[] printForward() {
        if (rows.isEmpty()) return new String[]{"EMPTY"};
        String[] out = new String[rows.size()];
        for (int i = 0; i < rows.size(); i++) out[i] = String.join(",", rows.get(i));
        return out;
    }

    public String[] printReverse() {
        if (rows.isEmpty()) return new String[]{"EMPTY"};
        String[] out = new String[rows.size()];
        for (int i = 0; i < rows.size(); i++) out[rows.size() - 1 - i] = String.join(",", rows.get(i));
        return out;
    }

    public String removeBack() {
        if (rows.isEmpty()) return "UNDERFLOW";
        return rows.remove(rows.size() - 1)[0];
    }

    public String removeFront() {
        if (rows.isEmpty()) return "UNDERFLOW";
        return rows.remove(0)[0];
    }
}
