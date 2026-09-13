import { View, TouchableOpacity, Alert } from 'react-native';
import { useState } from 'react';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { printToFileAsync } from 'expo-print';
import { useSQLiteContext } from 'expo-sqlite';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { useBillRepository } from '@/src/db/repositories/billRepository';
import { useDebtRepository } from '@/src/db/repositories/debtRepository';
import { useSavingsTargetRepository } from '@/src/db/repositories/savingsTargetRepository';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { formatCurrency, formatDate } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';
import { isNonHalalTx, BUNGA_BANK_CATEGORY, PURIFIKASI_CATEGORY } from '@/src/utils/purification';
import { RestoreService } from './restoreService';
import * as FileSystem from 'expo-file-system/legacy';

export default function ExportScreen() {
  const [loading, setLoading] = useState(false);
  const db = useSQLiteContext();
  const txRepo = useTransactionRepository();
  const accRepo = useAccountRepository();
  const billRepo = useBillRepository();
  const debtRepo = useDebtRepository();
  const targetRepo = useSavingsTargetRepository();

  const exportCSV = async () => {
    setLoading(true);
    try {
      const transactions = await txRepo.getAllTransactions();
      const accounts = await accRepo.getAllAccounts();

      const accountMap = new Map(accounts.map((a) => [a.id, a.name]));

      let csv = 'Date,Type,Category,Amount,Account,Note\n';
      transactions.forEach((tx) => {
        const accountName = accountMap.get(tx.accountId) || 'Unknown';
        csv += `${tx.date},${tx.type},${tx.category},${tx.amount},${accountName},"${tx.note || ''}"\n`;
      });

      const file = new File(Paths.document, `transactions_${Date.now()}.csv`);
      file.write(csv);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri);
      } else {
        Alert.alert('Success', `CSV saved to ${file.uri}`);
      }
    } catch (error) {
      console.error('Export CSV failed:', error);
      Alert.alert('Error', 'Failed to export CSV');
    } finally {
      setLoading(false);
    }
  };

  const exportJSON = async () => {
    setLoading(true);
    try {
      const [transactions, accounts, bills, debts, targets] = await Promise.all([
        txRepo.getAllTransactions(),
        accRepo.getAllAccounts(),
        billRepo.getAllBills(),
        debtRepo.getAllDebts(),
        targetRepo.getAllTargets(),
      ]);

      const backup = {
        version: '3.0',
        exportDate: new Date().toISOString(),
        schemaVersion: 3,
        data: {
          accounts,
          transactions,
          bills,
          debts,
          savings_targets: targets,
        },
      };

      const file = new File(Paths.document, `backup_${Date.now()}.json`);
      file.write(JSON.stringify(backup, null, 2));

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri);
      } else {
        Alert.alert('Success', `Backup saved to ${file.uri}`);
      }
    } catch (error) {
      console.error('Export JSON failed:', error);
      Alert.alert('Error', 'Failed to create backup');
    } finally {
      setLoading(false);
    }
  };

  const exportPDF = async () => {
    setLoading(true);
    try {
      const [transactions, accounts] = await Promise.all([
        txRepo.getAllTransactions(),
        accRepo.getAllAccounts(),
      ]);

      const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
      const totalIncome = transactions
        .filter((t) => t.type === 'income' && !isNonHalalTx(t))
        .reduce((sum, t) => sum + t.amount, 0);
      const totalExpense = transactions
        .filter((t) => t.type === 'expense' && !isNonHalalTx(t))
        .reduce((sum, t) => sum + t.amount, 0);
      const bungaMasuk = transactions
        .filter((t) => t.category === BUNGA_BANK_CATEGORY)
        .reduce((sum, t) => sum + t.amount, 0);
      const purifikasiKeluar = transactions
        .filter((t) => t.category === PURIFIKASI_CATEGORY)
        .reduce((sum, t) => sum + t.amount, 0);

      const html = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              h1 { color: #3B82F6; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #3B82F6; color: white; }
              .summary { margin: 20px 0; padding: 15px; background: #F3F4F6; border-radius: 8px; }
            </style>
          </head>
          <body>
            <h1>Money Tracker Report</h1>
            <p>Generated: ${formatDate(new Date().toISOString())}</p>

            <div class="summary">
              <h2>Summary</h2>
              <p><strong>Total Balance:</strong> ${formatCurrency(totalBalance)}</p>
              <p><strong>Total Income:</strong> ${formatCurrency(totalIncome)}</p>
              <p><strong>Total Expense:</strong> ${formatCurrency(totalExpense)}</p>
              <p><strong>Net:</strong> ${formatCurrency(totalIncome - totalExpense)}</p>
              <p><strong>Bunga diterima (non-halal):</strong> ${formatCurrency(bungaMasuk)}</p>
              <p><strong>Purifikasi disalurkan:</strong> ${formatCurrency(purifikasiKeluar)}</p>
            </div>

            <h2>Accounts</h2>
            <table>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Balance</th>
              </tr>
              ${accounts
                .map(
                  (acc) => `
                <tr>
                  <td>${acc.name}</td>
                  <td>${acc.type}</td>
                  <td>${formatCurrency(acc.balance)}</td>
                </tr>
              `
                )
                .join('')}
            </table>

            <h2>Recent Transactions</h2>
            <table>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Category</th>
                <th>Amount</th>
              </tr>
              ${transactions
                .slice(0, 50)
                .map(
                  (tx) => `
                <tr>
                  <td>${formatDate(tx.date)}</td>
                  <td>${tx.type}</td>
                  <td>${tx.category}</td>
                  <td>${formatCurrency(tx.amount)}</td>
                </tr>
              `
                )
                .join('')}
            </table>
          </body>
        </html>
      `;

      const { uri } = await printToFileAsync({ html });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      } else {
        Alert.alert('Success', `PDF saved to ${uri}`);
      }
    } catch (error) {
      console.error('Export PDF failed:', error);
      Alert.alert('Error', 'Failed to generate PDF');
    } finally {
      setLoading(false);
    }
  };

  const restoreBackup = async () => {
    try {
      // Show confirmation dialog first
      Alert.alert(
        'Restore Backup',
        '⚠️ This will replace ALL existing data with data from the backup file. This action cannot be undone.\n\nAre you sure you want to continue?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Restore',
            style: 'destructive',
            onPress: async () => {
              setLoading(true);
              try {
                // Pick JSON file
                const result = await DocumentPicker.getDocumentAsync({
                  type: 'application/json',
                  copyToCacheDirectory: true,
                });

                if (result.canceled) {
                  setLoading(false);
                  return;
                }

                const fileUri = result.assets[0].uri;

                // Read file content
                const content = await FileSystem.readAsStringAsync(fileUri);

                // Restore using service
                const restoreService = new RestoreService(db);
                const restoreResult = await restoreService.restoreFromJSON(content);

                if (restoreResult.success && restoreResult.counts) {
                  Alert.alert(
                    'Restore Successful',
                    `Backup restored successfully!\n\n` +
                      `Accounts: ${restoreResult.counts.accounts}\n` +
                      `Transactions: ${restoreResult.counts.transactions}\n` +
                      `Bills: ${restoreResult.counts.bills}\n` +
                      `Debts: ${restoreResult.counts.debts}\n` +
                      `Savings Targets: ${restoreResult.counts.savings_targets}`
                  );
                } else {
                  Alert.alert('Restore Failed', restoreResult.message);
                }
              } catch (error) {
                console.error('Restore failed:', error);
                Alert.alert('Error', 'Failed to restore backup: ' + (error instanceof Error ? error.message : 'Unknown error'));
              } finally {
                setLoading(false);
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Restore error:', error);
      Alert.alert('Error', 'Failed to open file picker');
    }
  };

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { padding: 16 } }} edges={['bottom']}>
      <ThemedText variant="title" className="mb-4">
        Export & Backup
      </ThemedText>

      <ThemedText variant="body" className="mb-6 text-gray-600 dark:text-gray-400">
        Export your financial data or create a backup to restore later.
      </ThemedText>

      <TouchableOpacity
        onPress={exportCSV}
        disabled={loading}
        className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center"
      >
        <View className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full items-center justify-center mr-4">
          <Feather name="file-text" size={24} color="#10B981" />
        </View>
        <View className="flex-1">
          <ThemedText variant="subtitle">Export CSV</ThemedText>
          <ThemedText variant="caption">Transaction data in spreadsheet format</ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color="#9CA3AF" />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={exportJSON}
        disabled={loading}
        className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center"
      >
        <View className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full items-center justify-center mr-4">
          <Feather name="database" size={24} color="#3B82F6" />
        </View>
        <View className="flex-1">
          <ThemedText variant="subtitle">Full Backup (JSON)</ThemedText>
          <ThemedText variant="caption">All data for restore</ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color="#9CA3AF" />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={exportPDF}
        disabled={loading}
        className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center"
      >
        <View className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full items-center justify-center mr-4">
          <Feather name="file" size={24} color="#EF4444" />
        </View>
        <View className="flex-1">
          <ThemedText variant="subtitle">PDF Report</ThemedText>
          <ThemedText variant="caption">Printable financial summary</ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color="#9CA3AF" />
      </TouchableOpacity>

      <View className="h-px bg-gray-200 dark:bg-gray-700 my-4" />

      <TouchableOpacity
        onPress={restoreBackup}
        disabled={loading}
        className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center border-2 border-orange-200 dark:border-orange-900/50"
      >
        <View className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-full items-center justify-center mr-4">
          <Feather name="upload" size={24} color="#F97316" />
        </View>
        <View className="flex-1">
          <ThemedText variant="subtitle">Restore from Backup</ThemedText>
          <ThemedText variant="caption" className="text-orange-600 dark:text-orange-400">
            Replace all data with backup file
          </ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color="#9CA3AF" />
      </TouchableOpacity>

      {loading && (
        <View className="mt-4 items-center">
          <ThemedText variant="caption" className="text-blue-600">
            Processing...
          </ThemedText>
        </View>
      )}
    </Screen>
  );
}
