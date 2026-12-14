/* a new endorsement, as a page: the request type, who it is for, the details, then send */
import {PageHeader} from '../components/ui';
import EndorsementForm from '../forms/EndorsementForm';
import * as S from '../data/seed';
import * as R from '../data/requests';
import type {EnType} from '../api/schema';
import type {PageProps} from '../router';

export default function NewEndorsement({query}: Pick<PageProps, 'query'>) {
  const type = query?.get('type') || '', emp = S.EMP.find(e => e.id === query?.get('emp'))?.id, mode = query?.get('mode');
  return <>
    <PageHeader crumbs={[['Requests', '#/requests?sec=endorse'], ['Endorsements', '#/requests?sec=endorse'], ['New endorsement']]} title="New endorsement" sub="Change who is covered, or how. CrescentCare and the insurer get it as soon as you send it." back="#/requests?sec=endorse" />
    <EndorsementForm type={type in R.EN_TYPES ? type as EnType : undefined} emp={emp} mode={mode === 'form' ? 'form' : 'online'} />
  </>;
}
